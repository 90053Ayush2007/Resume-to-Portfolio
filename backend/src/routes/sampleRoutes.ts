import { Router } from 'express';
import { AppError } from '../middleware/errorHandler.js';
import { processPdfResumeBuffer } from '../services/portfolioPipeline.js';
import { findSampleResume, SAMPLE_RESUMES } from '../utils/sampleResumes.js';

export const sampleRoutes = Router();

sampleRoutes.get('/samples', (_req, res) => {
  res.json({
    samples: SAMPLE_RESUMES.map(({ id, name, headline, description, layoutHint, highlights }) => ({
      id,
      name,
      headline,
      description,
      layoutHint,
      highlights,
    })),
  });
});

sampleRoutes.get('/samples/:id/pdf', async (req, res) => {
  const sample = findSampleResume(req.params.id);
  if (!sample) {
    throw new AppError(404, 'SAMPLE_NOT_FOUND', 'Requested sample resume was not found.');
  }

  const pdfBuffer = await sample.buildPdf();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${sample.fileName}"`);
  res.send(pdfBuffer);
});

sampleRoutes.post('/samples/:id/generate', async (req, res) => {
  const sample = findSampleResume(req.params.id);
  if (!sample) {
    throw new AppError(404, 'SAMPLE_NOT_FOUND', 'Requested sample resume was not found.');
  }

  const pdfBuffer = await sample.buildPdf();
  const payload = await processPdfResumeBuffer(pdfBuffer, sample.fileName);
  res.status(201).json(payload);
});
