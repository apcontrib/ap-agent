import { NextRequest, NextResponse } from 'next/server';
import * as db from '@/lib/db';

export const runtime = 'nodejs';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const conversation = db.getConversation(id);
    if (!conversation) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const messages = db.getMessages(id);
    return NextResponse.json({ ...conversation, messages });
  } catch (err) {
    console.error('[GET /api/conversations/[id]]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const body = await req.json();

    if (body.title !== undefined) {
      db.updateConversationTitle(id, body.title);
    }
    if (body.model !== undefined) {
      db.updateConversationModel(id, body.model);
    }

    const conversation = db.getConversation(id);
    return NextResponse.json(conversation);
  } catch (err) {
    console.error('[PATCH /api/conversations/[id]]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    db.deleteConversation(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[DELETE /api/conversations/[id]]', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
