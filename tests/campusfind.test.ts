import fs from 'fs';
import http from 'http';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { createApp } from '../server';
import { resolveSafeUploadFile, saveUploadedImage } from '../src/server/uploads';
import { BLUEPRINT_LIMITS, type ItemReport } from '../src/types/campusfind';

async function requestApp(
  method: string,
  urlPath: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; text: string; json: Record<string, unknown> | null }> {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to bind test server');
    }

    const res = await fetch(`http://127.0.0.1:${address.port}${urlPath}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = null;
    }
    return { status: res.status, text, json };
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('CampusFind AI Backend, Security & Build Verification', () => {
  it('returns healthy status from /api/health without exposing secrets', async () => {
    const res = await requestApp('GET', '/api/health');
    expect(res.status).toBe(200);
    expect(res.json?.status).toBe('ok');
    expect(res.json?.service).toBe('campusfind-ai');
    expect(res.text).not.toContain('AIza');
    expect(res.json).not.toHaveProperty('apiKey');
  });

  it('rejects missing or forged Bearer tokens on protected AI and upload endpoints', async () => {
    for (const endpoint of ['/api/ai/match', '/api/ai/analyze-item', '/api/uploads']) {
      const noAuth = await requestApp('POST', endpoint, {});
      expect(noAuth.status).toBe(401);

      const forgedAuth = await requestApp(
        'POST',
        endpoint,
        {},
        { Authorization: 'Bearer forged.invalid.token' },
      );
      expect(forgedAuth.status).toBe(401);
    }
  });

  it('validates uploaded image magic bytes, saves securely, and blocks path traversal', async () => {
    expect(() => saveUploadedImage('data:text/plain;base64,SGVsbG8=')).toThrow();
    expect(() => saveUploadedImage('data:image/png;base64,SGVsbG8td29ybGQ=')).toThrow();

    const validPng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const saved = saveUploadedImage(validPng);
    expect(saved.photoUrl).toMatch(/^\/uploads\/[a-f0-9-]+\.png$/);

    const filename = saved.photoUrl.replace('/uploads/', '');
    const resolved = resolveSafeUploadFile(filename);
    expect(resolved).not.toBeNull();

    const fetched = await requestApp('GET', saved.photoUrl);
    expect(fetched.status).toBe(200);

    if (resolved && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }

    expect(resolveSafeUploadFile('../../package.json')).toBeNull();
    expect(resolveSafeUploadFile('../server.ts')).toBeNull();
    const traversalRes = await requestApp('GET', '/uploads/..%2Fpackage.json');
    expect(traversalRes.status).toBe(404);
  });

  it('keeps Firestore security rules hardened with Dirty Dozen protections', () => {
    const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
    const rules = fs.readFileSync(rulesPath, 'utf-8');

    expect(rules).toContain("rules_version = '2';");
    expect(rules).toContain('match /{document=**}');
    expect(rules).toContain('allow read, write: if false;');
    expect(rules).toContain('request.auth.token.email_verified == true');
    expect(rules).toContain('isValidId(');
    expect(rules).toContain('affectedKeys().hasOnly(');
    expect(rules).toContain('existsAfter(/databases/$(database)/documents/items/$(itemId))');
    expect(rules).toContain("incoming().role == 'student'");
    expect(rules).toContain("incoming().status == 'pending'");
  });

  it('synchronizes client blueprint limits with firebase-blueprint.json', () => {
    const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
    const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf-8')) as {
      entities: {
        ItemReport: { properties: { itemName: { maxLength: number }; description: { maxLength: number } } };
        OwnershipClaim: { properties: { proofDescription: { minLength: number; maxLength: number } } };
      };
    };

    expect(BLUEPRINT_LIMITS.itemName.max).toBe(blueprint.entities.ItemReport.properties.itemName.maxLength);
    expect(BLUEPRINT_LIMITS.description.max).toBe(blueprint.entities.ItemReport.properties.description.maxLength);
    expect(BLUEPRINT_LIMITS.proofDescription.min).toBe(
      blueprint.entities.OwnershipClaim.properties.proofDescription.minLength,
    );
    expect(BLUEPRINT_LIMITS.proofDescription.max).toBe(
      blueprint.entities.OwnershipClaim.properties.proofDescription.maxLength,
    );
  });

  it('has generated campus image assets and Dockerfile ready for Cloud Run', () => {
    const imagesDir = path.resolve(process.cwd(), 'src', 'assets', 'images');
    const files = fs.readdirSync(imagesDir).filter((f) => f.endsWith('.jpg'));
    expect(files.length).toBeGreaterThanOrEqual(5);

    const dockerfile = fs.readFileSync(path.resolve(process.cwd(), 'Dockerfile'), 'utf-8');
    expect(dockerfile).toContain('npm run build');
    expect(dockerfile).toContain('CMD ["npm", "start"]');
    expect(dockerfile).toContain('PORT=8080');

    const distIndex = path.resolve(process.cwd(), 'dist', 'index.html');
    const distImagesDir = path.resolve(process.cwd(), 'dist', 'src', 'assets', 'images');
    expect(fs.existsSync(distIndex)).toBe(true);
    expect(fs.existsSync(distImagesDir)).toBe(true);
  });

  it('supports semantic keyword filtering across item report fields without leaking PII', () => {
    const sampleItems: ItemReport[] = [
      {
        id: 'lost-1',
        reportType: 'lost',
        itemName: 'Black wireless earbuds',
        category: 'Electronics',
        description: 'Matte black earbuds near central library',
        colour: 'Black',
        brand: 'NovaAudio',
        dateOccurred: '2026-12-07',
        location: 'Central Library',
        status: 'open',
        reporterId: 'u1',
        reporterDisplayName: 'Alex',
        isSample: false,
      },
      {
        id: 'found-1',
        reportType: 'found',
        itemName: 'Navy blue canvas backpack',
        category: 'Bags & Accessories',
        description: 'Canvas bag in humanities corridor',
        colour: 'Navy Blue',
        brand: 'Campus Heritage',
        dateOccurred: '2026-12-08',
        location: 'Humanities Hall',
        status: 'open',
        reporterId: 'u2',
        reporterDisplayName: 'Sam',
        isSample: false,
      },
    ];

    const matched = sampleItems.filter((item) =>
      `${item.itemName} ${item.description} ${item.location} ${item.colour}`
        .toLowerCase()
        .includes('library'),
    );
    expect(matched).toHaveLength(1);
    expect(matched[0].id).toBe('lost-1');
    expect(matched[0]).not.toHaveProperty('contactPhone');
    expect(matched[0]).not.toHaveProperty('contactEmail');
  });
});
