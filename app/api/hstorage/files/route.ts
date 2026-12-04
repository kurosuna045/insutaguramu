import { NextRequest, NextResponse } from 'next/server';
import {
  deleteVaultFile,
  listAllHStorageAssets,
  registerLiveHStorageRecord,
} from '@/lib/hstorage-server';
import type { HStorageAsset } from '@/lib/types';

export async function GET() {
  const result = listAllHStorageAssets();
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as HStorageAsset;
    if (!body?.id || !body?.directUrl) {
      return NextResponse.json({ error: 'Invalid asset payload' }, { status: 400 });
    }
    const saved = registerLiveHStorageRecord(body);
    return NextResponse.json({ asset: saved });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to register asset' },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }
  const ok = deleteVaultFile(id);
  if (!ok) {
    return NextResponse.json(
      { error: '削除対象が見つかりません（サンプル素材は削除対象外です）。' },
      { status: 404 },
    );
  }
  return NextResponse.json({ deleted: id });
}
