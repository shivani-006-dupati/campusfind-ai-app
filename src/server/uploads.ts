import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // 3 MB

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function saveUploadedImage(dataUrl: string): { photoUrl: string; sizeBytes: number } {
  if (typeof dataUrl !== 'string') {
    throw new Error('Image payload must be a string.');
  }

  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }

  const mimeType = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('Image must be between 1 byte and 3 MB.');
  }

  if (!hasValidMagicBytes(buffer, mimeType)) {
    throw new Error('Uploaded file content does not match its declared image format.');
  }

  ensureUploadsDir();
  const ext = MIME_TO_EXT[mimeType] || '.jpg';
  const fileName = `${crypto.randomUUID()}${ext}`;
  const resolvedPath = path.resolve(UPLOADS_DIR, fileName);

  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid destination path.');
  }

  fs.writeFileSync(resolvedPath, buffer);
  return {
    photoUrl: `/uploads/${fileName}`,
    sizeBytes: buffer.length,
  };
}

export function resolveSafeUploadFile(requestedName: string): string | null {
  if (!/^[a-f0-9\-]+\.(jpg|png|webp)$/i.test(requestedName)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, requestedName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  return resolved;
}
