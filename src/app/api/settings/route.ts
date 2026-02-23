import { NextRequest, NextResponse } from 'next/server';
import * as db from '@/lib/db';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const settings = db.getSettings();
    // Mask the API key in response (show only last 4 chars)
    const maskedKey = settings.openrouterApiKey
      ? '••••••••' + settings.openrouterApiKey.slice(-4)
      : '';
    return NextResponse.json({ ...settings, openrouterApiKey: maskedKey });
  } catch (err) {
    console.error('[GET /api/settings]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Only update fields that are provided and not the masked placeholder
    const updates: Record<string, string> = {};
    if (body.openrouterApiKey && !body.openrouterApiKey.startsWith('••••'))
      updates.openrouterApiKey = body.openrouterApiKey;
    if (body.ollamaUrl !== undefined) updates.ollamaUrl = body.ollamaUrl;
    if (body.defaultModel !== undefined) updates.defaultModel = body.defaultModel;
    if (body.systemPrompt !== undefined) updates.systemPrompt = body.systemPrompt;

    db.saveSettings(updates);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[POST /api/settings]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function GET_models() {
  return NextResponse.json({ models: [] });
}
