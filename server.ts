import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { requireFirebaseAuth, type AuthenticatedRequest } from './src/server/auth.ts';
import {
  analyzeItemPhotoWithGemini,
  evaluateMatchesWithGemini,
  type ItemComparisonInput,
} from './src/server/gemini.ts';
import { ensureUploadsDir, resolveSafeUploadFile, saveUploadedImage } from './src/server/uploads.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function validateItemInput(raw: unknown): ItemComparisonInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.id !== 'string' ||
    (item.reportType !== 'lost' && item.reportType !== 'found') ||
    typeof item.itemName !== 'string' ||
    typeof item.category !== 'string' ||
    typeof item.description !== 'string' ||
    typeof item.colour !== 'string' ||
    typeof item.dateOccurred !== 'string' ||
    typeof item.location !== 'string'
  ) {
    return null;
  }

  return {
    id: item.id.slice(0, 128),
    reportType: item.reportType,
    itemName: item.itemName.slice(0, 120),
    category: item.category.slice(0, 60),
    description: item.description.slice(0, 1500),
    colour: item.colour.slice(0, 60),
    brand: typeof item.brand === 'string' ? item.brand.slice(0, 80) : '',
    dateOccurred: item.dateOccurred.slice(0, 10),
    location: item.location.slice(0, 160),
    photoUrl: typeof item.photoUrl === 'string' ? item.photoUrl.slice(0, 500) : '',
  };
}

export function createApp() {
  const app = express();
  ensureUploadsDir();

  app.use(express.json({ limit: '5mb' }));

  // Health check endpoint for Cloud Run readiness & liveness
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'campusfind-ai',
      timestamp: new Date().toISOString(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Serve uploaded item photographs safely with strict path confinement
  app.get('/uploads/:filename', (req, res) => {
    const resolved = resolveSafeUploadFile(req.params.filename);
    if (!resolved) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Upload item photograph (authenticated)
  app.post('/api/uploads', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    try {
      const { dataUrl } = (req.body || {}) as { dataUrl?: unknown };
      if (typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'dataUrl string is required.' });
        return;
      }
      const saved = saveUploadedImage(dataUrl);
      res.status(201).json(saved);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Image upload failed.';
      res.status(400).json({ error: message });
    }
  });

  // Analyze item photo using Gemini AI (authenticated)
  app.post('/api/ai/analyze-item', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { dataUrl, hint } = (req.body || {}) as { dataUrl?: unknown; hint?: unknown };
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        res.status(400).json({ error: 'Valid image dataUrl is required.' });
        return;
      }
      const suggestion = await analyzeItemPhotoWithGemini(
        dataUrl,
        typeof hint === 'string' ? hint : undefined,
      );
      res.status(200).json(suggestion);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI photo analysis failed.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  // AI-Powered Lost & Found Item Matching (authenticated)
  app.post('/api/ai/match', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const body = (req.body || {}) as { targetItem?: unknown; candidateItems?: unknown };
      const targetItem = validateItemInput(body.targetItem);
      if (!targetItem) {
        res.status(400).json({ error: 'Invalid targetItem payload.' });
        return;
      }

      if (!Array.isArray(body.candidateItems)) {
        res.status(400).json({ error: 'candidateItems must be an array.' });
        return;
      }

      const oppositeType = targetItem.reportType === 'lost' ? 'found' : 'lost';
      const candidates = body.candidateItems
        .map(validateItemInput)
        .filter((item): item is ItemComparisonInput => item !== null && item.reportType === oppositeType)
        .slice(0, 10);

      if (candidates.length === 0) {
        res.status(200).json({ matches: [] });
        return;
      }

      const matches = await evaluateMatchesWithGemini(targetItem, candidates);
      res.status(200).json({ matches });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI matching evaluation failed.';
      const status = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusFind AI server listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.VITEST !== 'true') {
  startServer().catch((err) => {
    console.error('Failed to start CampusFind AI server:', err);
    process.exit(1);
  });
}
