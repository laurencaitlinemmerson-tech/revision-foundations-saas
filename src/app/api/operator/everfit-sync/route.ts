import { NextRequest, NextResponse } from 'next/server';
import { operatorPasswordMatches } from '@/lib/operatorAuth';
import { syncEverfit } from '@/lib/everfitServerSync';

/**
 * Runs the Everfit sync on demand, for testing or catching up a missed day.
 * Same operator password as the rest of /api/operator.
 */
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  if (!operatorPasswordMatches(req.headers.get('x-operator-pw') ?? '')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const days = Math.min(14, Math.max(1, Number(new URL(req.url).searchParams.get('days')) || 2));
  const result = await syncEverfit({ days });
  return NextResponse.json(result, { status: result.ok ? 200 : result.reason === 'not_configured' ? 503 : 502 });
}
