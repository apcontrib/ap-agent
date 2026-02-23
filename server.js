/**
 * OpenChat Server — Zero-dependency Node.js backend
 * Serves the SPA frontend and proxies streaming chat to OpenRouter/Ollama
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, '.data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const CONVERSATIONS_FILE = path.join(DATA_DIR, 'conversations.json');
const MESSAGES_DIR = path.join(DATA_DIR, 'messages');

// ─── Storage Initialization ─────────────────────────────────────────────────

fs.mkdirSync(MESSAGES_DIR, { recursive: true });

// ─── JSON Helpers ─────────────────────────────────────────────────────────────

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

// ─── Conversations ────────────────────────────────────────────────────────────

function getConversations() {
  return readJson(CONVERSATIONS_FILE, []).sort((a, b) => b.updatedAt - a.updatedAt);
}

function getConversation(id) {
  return getConversations().find((c) => c.id === id) || null;
}

function createConversation(model, title = 'New Chat') {
  const conversations = readJson(CONVERSATIONS_FILE, []);
  const conv = {
    id: crypto.randomUUID(),
    title,
    model: model || getSettings().defaultModel,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  conversations.push(conv);
  writeJson(CONVERSATIONS_FILE, conversations);
  return conv;
}

function updateConversation(id, updates) {
  const conversations = readJson(CONVERSATIONS_FILE, []);
  const idx = conversations.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  conversations[idx] = { ...conversations[idx], ...updates, updatedAt: Date.now() };
  writeJson(CONVERSATIONS_FILE, conversations);
  return conversations[idx];
}

function deleteConversation(id) {
  const conversations = readJson(CONVERSATIONS_FILE, []);
  writeJson(CONVERSATIONS_FILE, conversations.filter((c) => c.id !== id));
  try {
    fs.unlinkSync(path.join(MESSAGES_DIR, `${id}.json`));
  } catch {}
}

// ─── Messages ────────────────────────────────────────────────────────────────

function getMessages(convId) {
  return readJson(path.join(MESSAGES_DIR, `${convId}.json`), []);
}

function saveMessage(convId, role, content) {
  const messages = getMessages(convId);
  const msg = {
    id: crypto.randomUUID(),
    conversationId: convId,
    role,
    content,
    createdAt: Date.now(),
  };
  messages.push(msg);
  writeJson(path.join(MESSAGES_DIR, `${convId}.json`), messages);
  updateConversation(convId, { updatedAt: Date.now() });
  return msg;
}

// ─── Settings ─────────────────────────────────────────────────────────────────

const DEFAULT_SETTINGS = {
  openrouterApiKey: '',
  ollamaUrl: 'http://localhost:11434',
  defaultModel: 'deepseek/deepseek-chat-v3-0324:free',
  systemPrompt:
    'You are a helpful, accurate, and thoughtful AI assistant. Provide clear, detailed, well-structured responses. For code, always use proper markdown code blocks with the language specified.',
};

function getSettings() {
  return { ...DEFAULT_SETTINGS, ...readJson(SETTINGS_FILE, {}) };
}

function saveSettings(updates) {
  const current = getSettings();
  writeJson(SETTINGS_FILE, { ...current, ...updates });
}

// ─── HTTP Helpers ─────────────────────────────────────────────────────────────

async function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk.toString()));
    req.on('end', () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function jsonRes(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' });
  res.end(JSON.stringify(data));
}

// ─── Static File Server ───────────────────────────────────────────────────────

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function serveStatic(res, urlPath) {
  const filePath = path.join(__dirname, 'public', urlPath === '/' ? 'index.html' : urlPath);
  try {
    const content = fs.readFileSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    res.end(content);
  } catch {
    // SPA fallback
    try {
      const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  }
}

// ─── Chat Streaming ───────────────────────────────────────────────────────────

async function handleChat(req, res) {
  const body = await readBody(req);
  const { messages, model, conversationId } = body;

  if (!messages?.length || !model || !conversationId) {
    return jsonRes(res, { error: 'Missing required fields: messages, model, conversationId' }, 400);
  }

  const settings = getSettings();
  const isOllama = model.startsWith('ollama:');
  const apiKey = process.env.OPENROUTER_API_KEY || settings.openrouterApiKey || '';

  if (!isOllama && !apiKey) {
    return jsonRes(
      res,
      { error: 'No API key configured. Please add your OpenRouter API key in ⚙ Settings.' },
      400
    );
  }

  // Persist new user message
  const lastMsg = messages[messages.length - 1];
  if (lastMsg?.role === 'user') {
    const existing = getMessages(conversationId);
    const lastUserInDb = [...existing].reverse().find((m) => m.role === 'user');
    if (!lastUserInDb || lastUserInDb.content !== lastMsg.content) {
      saveMessage(conversationId, 'user', lastMsg.content);
      // Auto-title from first user message
      const userCount = existing.filter((m) => m.role === 'user').length;
      if (userCount === 0) {
        const raw = lastMsg.content.replace(/\n/g, ' ').trim();
        updateConversation(conversationId, {
          title: raw.length > 60 ? raw.slice(0, 60) + '…' : raw,
        });
      }
    }
  }

  // Build upstream request
  let apiUrl, headers, actualModel;

  if (isOllama) {
    const ollamaBase = settings.ollamaUrl || 'http://localhost:11434';
    apiUrl = `${ollamaBase}/v1/chat/completions`;
    headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ollama' };
    actualModel = model.replace('ollama:', '');
  } else {
    apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
    headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': `http://localhost:${PORT}`,
      'X-Title': 'OpenChat',
    };
    actualModel = model;
  }

  const systemPrompt = settings.systemPrompt;
  const aiMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  // Set up SSE response
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  try {
    const upstream = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model: actualModel, messages: aiMessages, stream: true, max_tokens: 32000 }),
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      res.write(`data: ${JSON.stringify({ error: `Upstream ${upstream.status}: ${errText.slice(0, 200)}` })}\n\n`);
      res.end();
      return;
    }

    let fullContent = '';
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buf += decoder.decode(value, { stream: true });
      const parts = buf.split('\n');
      buf = parts.pop() ?? '';

      for (const line of parts) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;

        const data = trimmed.slice(6);
        if (data === '[DONE]') {
          if (fullContent) saveMessage(conversationId, 'assistant', fullContent);
          res.write('data: [DONE]\n\n');
          res.end();
          return;
        }

        try {
          const parsed = JSON.parse(data);
          const chunk = parsed.choices?.[0]?.delta?.content ?? '';
          if (chunk) {
            fullContent += chunk;
            res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
          }
        } catch {
          /* skip malformed chunks */
        }
      }
    }

    // Stream ended without [DONE]
    if (fullContent) saveMessage(conversationId, 'assistant', fullContent);
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    console.error('[chat stream error]', err.message);
    try {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    } catch {}
  }
}

// ─── Main Request Handler ─────────────────────────────────────────────────────

const server = http.createServer(async (req, res) => {
  // Security & CORS headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = url.pathname;
  const m = req.method;

  // ── API Routes ──────────────────────────────────────────────────────────────

  if (p === '/api/conversations' && m === 'GET') {
    return jsonRes(res, getConversations());
  }

  if (p === '/api/conversations' && m === 'POST') {
    const b = await readBody(req);
    return jsonRes(res, createConversation(b.model, b.title), 201);
  }

  const convMatch = p.match(/^\/api\/conversations\/([^/]+)$/);
  if (convMatch) {
    const id = convMatch[1];
    if (m === 'GET') {
      const conv = getConversation(id);
      if (!conv) return jsonRes(res, { error: 'Not found' }, 404);
      return jsonRes(res, { ...conv, messages: getMessages(id) });
    }
    if (m === 'PATCH') {
      const b = await readBody(req);
      const updated = updateConversation(id, b);
      return jsonRes(res, updated || { error: 'Not found' }, updated ? 200 : 404);
    }
    if (m === 'DELETE') {
      deleteConversation(id);
      return jsonRes(res, { success: true });
    }
  }

  if (p === '/api/chat' && m === 'POST') {
    return handleChat(req, res);
  }

  if (p === '/api/settings' && m === 'GET') {
    const s = getSettings();
    const masked = s.openrouterApiKey ? '••••••••' + s.openrouterApiKey.slice(-4) : '';
    return jsonRes(res, { ...s, openrouterApiKey: masked });
  }

  if (p === '/api/settings' && m === 'POST') {
    const b = await readBody(req);
    const updates = {};
    if (b.openrouterApiKey && !b.openrouterApiKey.startsWith('••••'))
      updates.openrouterApiKey = b.openrouterApiKey;
    if (b.ollamaUrl !== undefined) updates.ollamaUrl = b.ollamaUrl;
    if (b.defaultModel !== undefined) updates.defaultModel = b.defaultModel;
    if (b.systemPrompt !== undefined) updates.systemPrompt = b.systemPrompt;
    saveSettings(updates);
    return jsonRes(res, { success: true });
  }

  if (p.startsWith('/api/')) {
    return jsonRes(res, { error: 'Not found' }, 404);
  }

  // ── Static Files ────────────────────────────────────────────────────────────
  serveStatic(res, p);
});

// ─── Start ────────────────────────────────────────────────────────────────────

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n╔═══════════════════════════════════════╗');
  console.log('║           OpenChat v0.1 BETA          ║');
  console.log('╠═══════════════════════════════════════╣');
  console.log(`║  Running at: http://localhost:${PORT}     ║`);
  console.log('║  Zero dependencies — starts instantly ║');
  console.log('╚═══════════════════════════════════════╝\n');
  console.log('📋 Models: DeepSeek V3, R1, Llama 3.3, Qwen 2.5, Mistral, Gemma...');
  console.log('🔑 Add your OpenRouter API key in ⚙ Settings to start chatting.');
  console.log('🖥  For unlimited local inference: install Ollama (https://ollama.com)\n');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Set PORT env var to use a different port.`);
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});
