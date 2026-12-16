import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { assertValidPdfUpload, uploadPdfMiddleware } from '../middleware/upload.js';
import { processPdfResumeBuffer } from '../services/portfolioPipeline.js';
import { portfolioStore } from '../services/portfolioStore.js';
import { slugifyFilename } from '../utils/htmlEscape.js';

export const portfolioRoutes = Router();

portfolioRoutes.post('/portfolios/generate', uploadPdfMiddleware, async (req, res) => {
  const file = assertValidPdfUpload(req.file);
  const payload = await processPdfResumeBuffer(file.buffer, file.originalname);
  res.status(201).json(payload);
});

portfolioRoutes.get('/portfolios/:id', (req, res) => {
  const stored = portfolioStore.get(req.params.id);
  if (!stored) {
    throw new AppError(
      404,
      'PORTFOLIO_NOT_FOUND',
      'Portfolio not found or expired. Please upload the resume PDF again.'
    );
  }

  res.json({
    id: stored.id,
    profile: stored.profile,
    standaloneUrl: `/p/${stored.id}`,
    downloadUrl: `/api/portfolios/${stored.id}/download`,
  });
});

portfolioRoutes.get('/portfolios/:id/download', (req, res) => {
  const stored = portfolioStore.get(req.params.id);
  if (!stored) {
    throw new AppError(
      404,
      'PORTFOLIO_NOT_FOUND',
      'Portfolio not found or expired. Please upload the resume PDF again.'
    );
  }

  const filename = slugifyFilename(stored.profile.name);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.send(stored.html);
});

export function serveStandalonePortfolioPage(id: string): { html: string } {
  const stored = portfolioStore.get(id);
  if (!stored) {
    throw new AppError(
      404,
      'PORTFOLIO_NOT_FOUND',
      'This generated portfolio does not exist or has expired.'
    );
  }
  return { html: stored.html };
}
