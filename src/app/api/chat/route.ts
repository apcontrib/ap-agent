import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { NextRequest, NextResponse } from 'next/server';
import * as db from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages, model, conversationId } = body as {
      messages: Array<{ role: string; content: string }>;
      model: string;
      conversationId: string;
    };

    if (!conversationId || !model || !messages?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Load settings
    const settings = db.getSettings();
    const apiKey =
      process.env.OPENROUTER_API_KEY ||
      settings.openrouterApiKey ||
      '';

    // For Ollama (local) models, no API key needed
    const isOllama = model.startsWith('ollama:');

    if (!isOllama && !apiKey) {
      return NextResponse.json(
        {
          error:
            'No API key configured. Please add your OpenRouter API key in Settings (gear icon in sidebar).',
        },
        { status: 400 }
      );
    }

    // Save new user message to DB
    // The last message in the array is the newly submitted one
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.role === 'user') {
      const existingMessages = db.getMessages(conversationId);
      const lastDbUserMsg = [...existingMessages]
        .reverse()
        .find((m) => m.role === 'user');

      // Only save if it's a new message (not a retry/reload of the same message)
      if (!lastDbUserMsg || lastDbUserMsg.content !== lastMessage.content) {
        db.saveMessage(conversationId, 'user', lastMessage.content);

        // Auto-title: use first user message content
        const userMsgCount = existingMessages.filter((m) => m.role === 'user').length;
        if (userMsgCount === 0) {
          const raw = lastMessage.content.replace(/\n/g, ' ').trim();
          const title = raw.length > 60 ? raw.slice(0, 60) + '…' : raw;
          db.updateConversationTitle(conversationId, title);
        }
      }
    }

    // Build AI client
    let openaiClient;
    let actualModelId: string;

    if (isOllama) {
      const ollamaBase =
        process.env.OLLAMA_URL || settings.ollamaUrl || 'http://localhost:11434';
      openaiClient = createOpenAI({
        baseURL: `${ollamaBase}/v1`,
        apiKey: 'ollama', // required field, value ignored by Ollama
      });
      actualModelId = model.replace('ollama:', '');
    } else {
      openaiClient = createOpenAI({
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey,
        headers: {
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
          'X-Title': 'OpenChat',
        },
      });
      actualModelId = model;
    }

    const systemPrompt = settings.systemPrompt;

    // Build the message list for the AI (all messages)
    const aiMessages = messages.map((m) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    }));

    const result = streamText({
      model: openaiClient(actualModelId),
      system: systemPrompt,
      messages: aiMessages,
      // No artificial token limit — let the model's max context window decide
      maxTokens: 32000,
      onFinish: async ({ text }) => {
        if (text.trim()) {
          db.saveMessage(conversationId, 'assistant', text);
        }
      },
    });

    return result.toDataStreamResponse();
  } catch (err: unknown) {
    console.error('[/api/chat]', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
