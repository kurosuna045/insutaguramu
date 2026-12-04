import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isHStorageConfigured } from './hstorage-integration';
import type { HStorageAsset } from './types';

const VAULT_DIR = '/tmp/koma-hstorage';
const INDEX_FILE = path.join(VAULT_DIR, 'index.json');

export const HSTORAGE_QUOTA_BYTES = 100 * 1024 * 1024 * 1024; // 100 GB Free Tier

interface StoredVaultRecord extends HStorageAsset {
  diskFileName?: string;
}

function ensureVaultDir() {
  if (!fs.existsSync(VAULT_DIR)) {
    fs.mkdirSync(VAULT_DIR, { recursive: true });
  }
}

export function isLiveHStorageConfigured(): boolean {
  return isHStorageConfigured(process.env);
}

function readUserRecords(): StoredVaultRecord[] {
  ensureVaultDir();
  if (!fs.existsSync(INDEX_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(INDEX_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeUserRecords(records: StoredVaultRecord[]) {
  ensureVaultDir();
  fs.writeFileSync(INDEX_FILE, JSON.stringify(records, null, 2), 'utf8');
}

export function listAllHStorageAssets(): {
  assets: HStorageAsset[];
  usedBytes: number;
  quotaBytes: number;
  mode: 'live' | 'vault';
} {
  const assets = readUserRecords().map((item) => ({
    ...item,
    previewUrl:
      item.previewUrl ||
      (item.externalId
        ? `/api/hstorage/download?external_id=${encodeURIComponent(item.externalId)}`
        : item.directUrl),
  }));
  const usedBytes = assets.reduce((sum, item) => sum + item.sizeBytes, 0);

  return {
    assets,
    usedBytes,
    quotaBytes: HSTORAGE_QUOTA_BYTES,
    mode: isLiveHStorageConfigured() ? 'live' : 'vault',
  };
}

export function saveUploadedFileToVault(params: {
  id: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  isEncrypted: boolean;
  expiresLabel: string;
}): HStorageAsset {
  ensureVaultDir();
  const safeExt =
    path.extname(params.fileName).replace(/[^a-zA-Z0-9.]/g, '') || '.bin';
  const diskFileName = `${params.id}${safeExt}`;
  const fullPath = path.join(VAULT_DIR, diskFileName);
  fs.writeFileSync(fullPath, params.buffer);

  const sha256 = crypto
    .createHash('sha256')
    .update(params.buffer)
    .digest('hex')
    .slice(0, 16);
  const record: StoredVaultRecord = {
    id: params.id,
    fileName: params.fileName,
    mimeType: params.mimeType,
    sizeBytes: params.buffer.length,
    previewUrl: `/api/hstorage/file/${params.id}`,
    directUrl: `/api/hstorage/file/${params.id}`,
    shareUrl: `/api/hstorage/file/${params.id}?download=1`,
    isEncrypted: params.isEncrypted,
    expiresLabel: params.expiresLabel,
    sha256,
    mode: 'vault',
    createdAt: new Date().toISOString(),
    diskFileName,
  };

  const existing = readUserRecords().filter((r) => r.id !== params.id);
  writeUserRecords([record, ...existing]);
  return record;
}

export function registerLiveHStorageRecord(asset: HStorageAsset): HStorageAsset {
  const existing = readUserRecords().filter((r) => r.id !== asset.id);
  writeUserRecords([asset, ...existing]);
  return asset;
}

export function deleteVaultFile(id: string): boolean {
  const records = readUserRecords();
  const target = records.find((r) => r.id === id);
  if (!target) return false;
  if (target.diskFileName) {
    const fullPath = path.join(VAULT_DIR, target.diskFileName);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
  writeUserRecords(records.filter((r) => r.id !== id));
  return true;
}

export function resolveVaultFileForRead(id: string): {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
} | null {
  const records = readUserRecords();
  const found = records.find((r) => r.id === id);
  if (!found || !found.diskFileName) return null;
  const fullPath = path.join(VAULT_DIR, found.diskFileName);
  if (!fs.existsSync(fullPath)) return null;

  return {
    buffer: fs.readFileSync(fullPath),
    fileName: found.fileName,
    mimeType: found.mimeType,
  };
}
