import { NextRequest, NextResponse } from 'next/server';
import { saveUploadedFileToVault } from '@/lib/hstorage-server';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const fileName = searchParams.get('file_name') || `upload_${id}.jpg`;
    const isEncrypted = searchParams.get('is_encrypt') === 'true';
    const expiresLabel = searchParams.get('expires_label') || '無期限';
    const mimeType =
      req.headers.get('content-type') ||
      searchParams.get('mime_type') ||
      'image/jpeg';

    const arrayBuffer = await req.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.length === 0) {
      return NextResponse.json({ error: 'Empty upload payload' }, { status: 400 });
    }

    if (buffer.length > 20 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'ファイルサイズ上限（20MB）を超えています。' },
        { status: 413 },
      );
    }

    const asset = saveUploadedFileToVault({
      id,
      fileName,
      mimeType,
      buffer,
      isEncrypted,
      expiresLabel,
    });

    return NextResponse.json({ asset });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 },
    );
  }
}
