import { NextRequest, NextResponse } from 'next/server';
import { resolveVaultFileForRead } from '@/lib/hstorage-server';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const asDownload = searchParams.get('download') === '1';

  const resolved = resolveVaultFileForRead(id);
  if (!resolved) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const headers: Record<string, string> = {
    'Content-Type': resolved.mimeType,
    'Cache-Control': 'public, max-age=31536000, immutable',
  };

  if (asDownload) {
    headers['Content-Disposition'] = `attachment; filename="${encodeURIComponent(resolved.fileName)}"`;
  }

  return new NextResponse(new Uint8Array(resolved.buffer), {
    status: 200,
    headers,
  });
}
