import { Router } from 'express';
import { env } from '../config/env.js';
import { portfolioStore } from '../services/portfolioStore.js';

export const healthRoutes = Router();

healthRoutes.get('/health', (_req, res) => {
  const activeLlm =
    (env.llmProvider === 'gemini' && env.geminiApiKey) ||
    (env.llmProvider === 'openai' && env.openaiApiKey)
      ? env.llmProvider
      : 'none';

  res.json({
    status: 'ok',
    service: 'resume-to-portfolio-api',
    parserMode: activeLlm === 'none' ? 'deterministic' : `hybrid-${activeLlm}`,
    cachedPortfolios: portfolioStore.count(),
    timestamp: new Date().toISOString(),
  });
});
