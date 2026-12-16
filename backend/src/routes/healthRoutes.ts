import { Router } from 'express';
import { env } from '../config/env.js';
import { portfolioStore } from '../services/portfolioStore.js';

export const healthRoutes = Router();

healthRoutes.get('/', (_req, res) => {
  res.json({
    service: 'Resume to Portfolio API',
    version: '1.0.0',
    endpoints: [
      'GET /api/health',
      'GET /api/samples',
      'GET /api/samples/:id/pdf',
      'POST /api/samples/:id/generate',
      'POST /api/portfolios/generate',
      'GET /api/portfolios/:id',
      'GET /api/portfolios/:id/download',
      'GET /p/:id',
    ],
  });
});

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
