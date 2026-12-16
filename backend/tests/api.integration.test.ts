import PDFDocument from 'pdfkit';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { portfolioStore } from '../src/services/portfolioStore.js';

function createBlankPdfBuffer(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.rect(50, 50, 100, 100).stroke();
    doc.end();
  });
}

describe('API integration', () => {
  const app = createApp();

  beforeEach(() => {
    portfolioStore.clear();
  });

  it('serves API index, health check, and sample resume metadata', async () => {
    const apiIndex = await request(app).get('/api');
    expect(apiIndex.status).toBe(200);
    expect(apiIndex.body.endpoints).toContain('POST /api/portfolios/generate');

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const samples = await request(app).get('/api/samples');
    expect(samples.status).toBe(200);
    expect(samples.body.samples).toHaveLength(3);
  });

  it('generates, serves standalone page, and downloads static portfolio from sample PDF', async () => {
    const pdfRes = await request(app).get('/api/samples/alex-sharma/pdf');
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    const uploadRes = await request(app)
      .post('/api/portfolios/generate')
      .attach('resume', Buffer.from(pdfRes.body), 'alex-sharma-resume.pdf');

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.profile.name).toBe('Alex Sharma');
    expect(uploadRes.body.profile.meta.parseTimeMs).toBeGreaterThan(0);
    expect(uploadRes.body.profile.meta.wordCount).toBeGreaterThan(50);
    expect(uploadRes.body.profile.meta.linkCount).toBeGreaterThanOrEqual(3);
    expect(uploadRes.body.standaloneUrl).toMatch(/^\/p\/[a-f0-9]+$/);

    const standalone = await request(app).get(uploadRes.body.standaloneUrl);
    expect(standalone.status).toBe(200);
    expect(standalone.headers['content-type']).toContain('text/html');
    expect(standalone.text).toContain('Alex Sharma');

    const download = await request(app).get(uploadRes.body.downloadUrl);
    expect(download.status).toBe(200);
    expect(download.headers['content-disposition']).toContain('alex-sharma-portfolio.html');
  });

  it('returns clear errors for missing, non-PDF, spoofed, corrupt, and image-only PDFs', async () => {
    const missing = await request(app).post('/api/portfolios/generate');
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('MISSING_FILE');

    const txtFile = await request(app)
      .post('/api/portfolios/generate')
      .attach('resume', Buffer.from('plain text resume'), 'resume.txt');
    expect(txtFile.status).toBe(415);
    expect(txtFile.body.error.code).toBe('UNSUPPORTED_FILE_TYPE');

    const spoofed = await request(app)
      .post('/api/portfolios/generate')
      .attach('resume', Buffer.from('not really a pdf'), 'resume.pdf');
    expect(spoofed.status).toBe(415);
    expect(spoofed.body.error.code).toBe('INVALID_PDF_SIGNATURE');

    const corrupt = await request(app)
      .post('/api/portfolios/generate')
      .attach('resume', Buffer.from('%PDF-1.4\n%%%CORRUPTED_BYTES'), 'broken.pdf');
    expect(corrupt.status).toBe(422);
    expect(corrupt.body.error.code).toBe('CORRUPT_PDF');

    const blankPdf = await createBlankPdfBuffer();
    const blankRes = await request(app)
      .post('/api/portfolios/generate')
      .attach('resume', blankPdf, 'scanned.pdf');
    expect(blankRes.status).toBe(422);
    expect(blankRes.body.error.code).toBe('EMPTY_OR_SCANNED_PDF');

    const notFound = await request(app).get('/api/portfolios/nonexistent99');
    expect(notFound.status).toBe(404);
  });
});
