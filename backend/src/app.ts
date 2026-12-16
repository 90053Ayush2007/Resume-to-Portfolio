import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/healthRoutes.js';
import { portfolioRoutes, serveStandalonePortfolioPage } from './routes/portfolioRoutes.js';
import { sampleRoutes } from './routes/sampleRoutes.js';

export function createApp(): express.Express {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin,
      methods: ['GET', 'POST', 'OPTIONS'],
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', healthRoutes);
  app.use('/api', sampleRoutes);
  app.use('/api', portfolioRoutes);

  // Standalone generated static portfolio view
  app.get('/p/:id', (req, res) => {
    const { html } = serveStandalonePortfolioPage(req.params.id);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none';"
    );
    res.send(html);
  });

  // Serve built frontend assets when running single-server production mode
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const frontendDist = path.resolve(currentDir, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    app.get(/^\/(?!api\/|p\/).*/, (_req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
