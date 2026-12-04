import { NextRequest, NextResponse } from 'next/server';
import {
  getHStorageCredentials,
  getHStorageDownload,
  HStorageError,
} from '@/lib/hstorage-integration';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const externalId = searchParams.get('external_id') || '';
    const asDownload = searchParams.get('download') === '1';

    if (!externalId) {
      return NextResponse.json(
        { error: 'external_id が指定されていません。' },
        { status: 400 },
      );
    }

    const credentials = getHStorageCredentials(process.env);
    const downloaded = await getHStorageDownload(externalId, credentials);
    const bytes = await downloaded.blob.arrayBuffer();

    const headers: Record<string, string> = {
      'Content-Type': downloaded.contentType,
      'Cache-Control': 'private, max-age=300',
    };

    if (asDownload) {
      headers['Content-Disposition'] =
        `attachment; filename="${encodeURIComponent(downloaded.fileName)}"`;
    }

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers,
    });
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
            : 'HStorage からのダウンロードに失敗しました。',
      },
      { status: 500 },
    );
  }
}
