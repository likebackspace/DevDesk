import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';

export interface StorageProvider {
  upload(file: { buffer: Buffer; originalname: string; mimetype: string }): Promise<{
    key: string;
    url: string;
    provider: 'local' | 's3';
  }>;
  delete(key: string): Promise<void>;
}

class LocalStorageProvider implements StorageProvider {
  private root = path.resolve(process.cwd(), 'uploads');

  async upload(file: { buffer: Buffer; originalname: string; mimetype: string }) {
    await fs.mkdir(this.root, { recursive: true });
    const ext = path.extname(file.originalname).toLowerCase();
    const key = `${randomUUID()}${ext}`;
    await fs.writeFile(path.join(this.root, key), file.buffer);
    return {
      key,
      url: `${env.API_URL}/uploads/${key}`,
      provider: 'local' as const,
    };
  }

  async delete(key: string) {
    await fs.unlink(path.join(this.root, key)).catch(() => undefined);
  }
}

export function getStorageProvider(): StorageProvider {
  // S3 provider can be swapped in when AWS credentials are configured
  return new LocalStorageProvider();
}

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/json',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.pdf',
  '.txt',
  '.md',
  '.json',
  '.doc',
  '.docx',
]);
