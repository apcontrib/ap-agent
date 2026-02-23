import { NextRequest, NextResponse } from 'next/server';
import * as db from '@/lib/db';
import { DEFAULT_MODEL_ID } from '@/lib/models';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const conversations = db.listConversations();
    return NextResponse.json(conversations);
  } catch (err) {
    console.error('[GET /api/conversations]', err);
    return NextResponse.json({ error: 'Failed to load conversations' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const model = body.model ?? DEFAULT_MODEL_ID;
    const title = body.title ?? 'New Chat';
    const conversation = db.createConversation(model, title);
    return NextResponse.json(conversation, { status: 201 });
  } catch (err) {
    console.error('[POST /api/conversations]', err);
    return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
  }
}
