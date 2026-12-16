import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(currentDir, '../../../.env') });

export type LlmProvider = 'none' | 'gemini' | 'openai';

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseProvider(raw: string | undefined): LlmProvider {
  const normalized = (raw ?? 'none').trim().toLowerCase();
  if (normalized === 'gemini' || normalized === 'openai') {
    return normalized;
  }
  return 'none';
}

export const env = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  maxPdfSizeBytes: parsePositiveInt(process.env.MAX_PDF_SIZE_MB, 10) * 1024 * 1024,
  llmProvider: parseProvider(process.env.LLM_PROVIDER),
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? '',
  geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  openaiApiKey: process.env.OPENAI_API_KEY?.trim() ?? '',
  openaiModel: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
  llmTimeoutMs: parsePositiveInt(process.env.LLM_TIMEOUT_MS, 12000),
} as const;
