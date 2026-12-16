import {
  computeSectionVisibility,
  deriveBrandHandle,
  PortfolioProfileSchema,
  sanitizeUrl,
  type PortfolioProfile,
} from '@resume-to-portfolio/shared';
import { z } from 'zod';
import { env } from '../config/env.js';
import type { AnalyzedDocument } from './layoutAnalyzer.js';

const LlmExtractionSchema = z.object({
  name: z.string().min(1),
  headline: z.string().optional(),
  about: z.string().optional(),
  contact: z
    .object({
      email: z.string().optional(),
      phone: z.string().optional(),
      location: z.string().optional(),
      links: z
        .array(
          z.object({
            label: z.string().min(1),
            url: z.string().min(1),
            kind: z.enum(['github', 'linkedin', 'website', 'other']).default('other'),
          })
        )
        .default([]),
    })
    .default({ links: [] }),
  skills: z
    .array(
      z.object({
        category: z.string().min(1),
        items: z.array(z.string().min(1)).min(1),
      })
    )
    .default([]),
  experience: z
    .array(
      z.object({
        role: z.string().min(1),
        company: z.string().optional(),
        duration: z.string().optional(),
        location: z.string().optional(),
        highlights: z.array(z.string().min(1)).default([]),
        isInternship: z.boolean().default(false),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().min(1),
        subtitle: z.string().optional(),
        duration: z.string().optional(),
        url: z.string().optional(),
        techStack: z.array(z.string().min(1)).default([]),
        highlights: z.array(z.string().min(1)).default([]),
      })
    )
    .default([]),
  education: z
    .array(
      z.object({
        institution: z.string().min(1),
        degree: z.string().optional(),
        duration: z.string().optional(),
        grade: z.string().optional(),
        location: z.string().optional(),
        details: z.array(z.string().min(1)).default([]),
      })
    )
    .default([]),
  certifications: z
    .array(
      z.object({
        title: z.string().min(1),
        issuer: z.string().optional(),
        date: z.string().optional(),
        url: z.string().optional(),
        kind: z.enum(['certification', 'achievement']).default('certification'),
      })
    )
    .default([]),
});

function buildPrompt(doc: AnalyzedDocument): string {
  const linkLines = doc.links
    .map((l) => `- ${l.matchedText ?? 'Link'}: ${l.url}`)
    .join('\n');

  return [
    'Extract structured portfolio data strictly from the resume text below.',
    'RULES:',
    '1. Return ONLY valid JSON matching the schema: { name, headline?, about?, contact: { email?, phone?, location?, links: [{label, url, kind}] }, skills: [{category, items}], experience: [{role, company?, duration?, location?, highlights, isInternship}], projects: [{name, subtitle?, duration?, url?, techStack, highlights}], education: [{institution, degree?, duration?, grade?, location?, details}], certifications: [{title, issuer?, date?, url?, kind}] }.',
    '2. NEVER invent, infer, or fabricate facts, dates, summaries, metrics, or links not explicitly written in the resume.',
    '3. If a section is absent in the resume, omit optional fields or return an empty array [].',
    '',
    linkLines ? `DISCOVERED PDF HYPERLINKS:\n${linkLines}\n` : '',
    'RESUME TEXT:',
    doc.rawText.slice(0, 18000),
  ].join('\n');
}

function stripJsonFences(raw: string): string {
  return raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

async function requestGeminiJson(prompt: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.llmTimeoutMs);
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return payload.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  } finally {
    clearTimeout(timer);
  }
}

async function requestOpenAiJson(prompt: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.llmTimeoutMs);
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.openaiApiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: env.openaiModel,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'You are a precise JSON resume parser. Never invent unstated facts.',
          },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return payload.choices?.[0]?.message?.content ?? null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Optionally refines the deterministic extraction using Gemini or OpenAI when
 * configured via environment variables. Always falls back safely to the
 * deterministic result so the app works offline and with zero configuration.
 */
export async function refineWithOptionalLlm(
  deterministic: PortfolioProfile,
  doc: AnalyzedDocument
): Promise<PortfolioProfile> {
  const useGemini = env.llmProvider === 'gemini' && Boolean(env.geminiApiKey);
  const useOpenAi = env.llmProvider === 'openai' && Boolean(env.openaiApiKey);

  if (!useGemini && !useOpenAi) {
    return deterministic;
  }

  try {
    const prompt = buildPrompt(doc);
    const rawJson = useGemini
      ? await requestGeminiJson(prompt)
      : await requestOpenAiJson(prompt);

    if (!rawJson) return deterministic;

    const parsedJson: unknown = JSON.parse(stripJsonFences(rawJson));
    const validated = LlmExtractionSchema.safeParse(parsedJson);
    if (!validated.success) return deterministic;

    const data = validated.data;
    const safeLinks = data.contact.links
      .map((l) => {
        const safe = sanitizeUrl(l.url);
        return safe ? { ...l, url: safe } : null;
      })
      .filter((l): l is NonNullable<typeof l> => l !== null);

    // Preserve any annotation links discovered deterministically if LLM missed them
    const seen = new Set(safeLinks.map((l) => l.url.replace(/\/+$/, '').toLowerCase()));
    for (const detLink of deterministic.contact.links) {
      const key = detLink.url.replace(/\/+$/, '').toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        safeLinks.push(detLink);
      }
    }

    const baseProfile = {
      name: data.name.trim(),
      ...(data.headline?.trim() ? { headline: data.headline.trim() } : {}),
      brandHandle: deriveBrandHandle(data.name),
      ...(data.about?.trim() ? { about: data.about.trim() } : {}),
      contact: {
        ...(data.contact.email?.trim() ? { email: data.contact.email.trim() } : {}),
        ...(data.contact.phone?.trim() ? { phone: data.contact.phone.trim() } : {}),
        ...(data.contact.location?.trim() ? { location: data.contact.location.trim() } : {}),
        links: safeLinks,
      },
      skills: data.skills,
      experience: data.experience,
      projects: data.projects.map((p) => ({
        ...p,
        ...(p.url ? { url: sanitizeUrl(p.url) ?? undefined } : {}),
      })),
      education: data.education,
      certifications: data.certifications.map((c) => ({
        ...c,
        ...(c.url ? { url: sanitizeUrl(c.url) ?? undefined } : {}),
      })),
    };

    const { presentSections, omittedSections } = computeSectionVisibility(baseProfile);
    const refined: PortfolioProfile = {
      ...baseProfile,
      meta: {
        ...deterministic.meta,
        parserEngine: 'hybrid-llm',
        presentSections,
        omittedSections,
      },
    };

    return PortfolioProfileSchema.parse(refined);
  } catch {
    return deterministic;
  }
}
