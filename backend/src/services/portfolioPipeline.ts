import type { GeneratedPortfolioPayload } from '@resume-to-portfolio/shared';
import { analyzeDocumentLayout } from './layoutAnalyzer.js';
import { refineWithOptionalLlm } from './llmRefiner.js';
import { extractPdfPages } from './pdfExtractor.js';
import { generateStaticPortfolioHtml } from './portfolioGenerator.js';
import { portfolioStore } from './portfolioStore.js';
import { parseResumeDocument } from './resumeParser.js';

/**
 * Executes the full zero-manual-entry pipeline:
 * PDF Buffer -> Positioned Text & Hyperlinks -> Layout Analysis ->
 * Structured JSON Profile -> Optional LLM Refinement -> Static HTML Portfolio.
 */
export async function processPdfResumeBuffer(
  buffer: Buffer,
  fileName: string
): Promise<GeneratedPortfolioPayload> {
  const startedAt = performance.now();
  const pages = await extractPdfPages(buffer);
  const analyzed = analyzeDocumentLayout(pages);
  const deterministicProfile = parseResumeDocument(analyzed, fileName);
  const finalProfile = await refineWithOptionalLlm(deterministicProfile, analyzed);
  finalProfile.meta.parseTimeMs = Math.max(1, Math.round(performance.now() - startedAt));
  const html = generateStaticPortfolioHtml(finalProfile);
  const stored = portfolioStore.save(finalProfile, html);

  return {
    id: stored.id,
    profile: stored.profile,
    standaloneUrl: `/p/${stored.id}`,
    downloadUrl: `/api/portfolios/${stored.id}/download`,
  };
}
