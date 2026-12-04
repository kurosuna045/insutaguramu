import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  getHStorageCredentials,
  HStorageError,
  isHStorageConfigured,
  uploadImageFileToHStorage,
} from '@/lib/hstorage-integration';
import {
  registerLiveHStorageRecord,
  saveUploadedFileToVault,
} from '@/lib/hstorage-server';
import type { HStorageAsset } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const fileEntry = formData.get('file');
    const isEncrypted = formData.get('is_encrypt') === 'true';
    const expiresLabel = String(formData.get('expires_label') || '無期限');

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: 'アップロードするファイルが見つかりません。' },
        { status: 400 },
      );
    }

    const fileName = (fileEntry.name || 'photo.jpg').slice(0, 180);
    const mimeType = fileEntry.type || 'image/jpeg';
    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length === 0) {
      return NextResponse.json(
        { error: '空のファイルはアップロードできません。' },
        { status: 400 },
      );
    }

    if (buffer.length > 20 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'ファイルサイズ上限（20MB）を超えています。' },
        { status: 413 },
      );
    }

    const sha256 = crypto
      .createHash('sha256')
      .update(buffer)
      .digest('hex')
      .slice(0, 16);

    if (isHStorageConfigured(process.env)) {
      const credentials = getHStorageCredentials(process.env);
      const result = await uploadImageFileToHStorage(fileEntry, credentials, {
        fileName,
      });

      const previewUrl = `/api/hstorage/download?external_id=${encodeURIComponent(result.externalId)}`;
      const liveAsset: HStorageAsset = {
        id: result.externalId,
        externalId: result.externalId,
        fileName: result.fileName,
        mimeType,
        sizeBytes: buffer.length,
        previewUrl,
        directUrl: result.directUrl || previewUrl,
        shareUrl: result.shareUrl || previewUrl,
        isEncrypted,
        expiresLabel,
        sha256,
        mode: 'live',
        createdAt: new Date().toISOString(),
      };

      registerLiveHStorageRecord(liveAsset);
      return NextResponse.json({ asset: liveAsset, uploadResult: result });
    }

    // Fallback when HSTORAGE_* Secrets are not configured
    const fileId = `hs_${crypto.randomBytes(8).toString('hex')}`;
    const vaultAsset = saveUploadedFileToVault({
      id: fileId,
      fileName,
      mimeType,
      buffer,
      isEncrypted,
      expiresLabel,
    });

    return NextResponse.json({ asset: vaultAsset });
  } catch (err) {
    if (err instanceof HStorageError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status || 400 },
      );
    }
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'HStorage へのアップロード中にエラーが発生しました。',
      },
      { status: 500 },
    );
  }
}
