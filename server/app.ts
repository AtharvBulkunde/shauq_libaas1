import express, { type Response } from 'express';
import { env } from './config/environment.ts';
import { rateLimitMiddleware } from './middleware/auth.ts';
import { slAdminRouter } from './routes/slAdminRoutes.ts';
import { slStoreRouter } from './routes/slStoreRoutes.ts';

export function createApiApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers compatible with AI Studio iframe preview & Vercel hosting
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    next();
  });

  app.use(express.json({ limit: '4mb' }));

  app.get('/robots.txt', (_req, res: Response) => {
    res.type('text/plain').send('User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n');
  });

  app.get('/sitemap.xml', (_req, res: Response) => {
    const base = env.appUrl || 'http://localhost:3000';
    const urls = [
      '/',
      '/?page=shop',
      '/?page=mens',
      '/?page=womens',
      '/?page=kids',
      '/?page=track',
      '/?page=about',
      '/?page=contact',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${base}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.use('/api', rateLimitMiddleware(200, 60 * 1000));
  app.use('/api/admin', slAdminRouter);
  app.use('/api', slStoreRouter);

  return app;
}
