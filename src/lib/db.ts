import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import type { DBMessage, Conversation, AppSettings } from '@/types';
import { DEFAULT_MODEL_ID } from '@/lib/models';

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'openchat.db');

// Lazy-load better-sqlite3 (server-side only)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _db: any = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getDb(): any {
  if (!_db) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Database = require('better-sqlite3');
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    _db.pragma('foreign_keys = ON');
    initSchema(_db);
  }
  return _db;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function initSchema(db: any): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT 'New Chat',
      model TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conv
      ON messages(conversation_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_conversations_updated
      ON conversations(updated_at DESC);
  `);
}

// ─── Conversations ───────────────────────────────────────────────────────────

export function createConversation(model: string, title = 'New Chat'): Conversation {
  const db = getDb();
  const id = uuidv4();
  const now = Date.now();
  db.prepare(
    'INSERT INTO conversations (id, title, model, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, title, model, now, now);
  return { id, title, model, createdAt: now, updatedAt: now };
}

export function getConversation(id: string): Conversation | null {
  const db = getDb();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = db.prepare('SELECT * FROM conversations WHERE id = ?').get(id) as any;
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    model: row.model,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listConversations(): Conversation[] {
  const db = getDb();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = db.prepare('SELECT * FROM conversations ORDER BY updated_at DESC').all() as any[];
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    model: row.model,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export function updateConversationTitle(id: string, title: string): void {
  const db = getDb();
  db.prepare('UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?').run(
    title,
    Date.now(),
    id
  );
}

export function updateConversationModel(id: string, model: string): void {
  const db = getDb();
  db.prepare('UPDATE conversations SET model = ?, updated_at = ? WHERE id = ?').run(
    model,
    Date.now(),
    id
  );
}

export function deleteConversation(id: string): void {
  const db = getDb();
  db.prepare('DELETE FROM conversations WHERE id = ?').run(id);
}

// ─── Messages ────────────────────────────────────────────────────────────────

export function saveMessage(
  conversationId: string,
  role: 'user' | 'assistant' | 'system',
  content: string
): DBMessage {
  const db = getDb();
  const id = uuidv4();
  const now = Date.now();
  db.prepare(
    'INSERT INTO messages (id, conversation_id, role, content, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(id, conversationId, role, content, now);
  // Touch conversation timestamp
  db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(now, conversationId);
  return { id, conversationId, role, content, createdAt: now };
}

export function getMessages(conversationId: string): DBMessage[] {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC'
    )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .all(conversationId) as any[];
  return rows.map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role as 'user' | 'assistant' | 'system',
    content: row.content,
    createdAt: row.created_at,
  }));
}

// ─── Settings ────────────────────────────────────────────────────────────────

export function getSetting(key: string): string | null {
  const db = getDb();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as any;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
}

export function getSettings(): AppSettings {
  return {
    openrouterApiKey: getSetting('openrouter_api_key') ?? '',
    ollamaUrl: getSetting('ollama_url') ?? 'http://localhost:11434',
    defaultModel: getSetting('default_model') ?? DEFAULT_MODEL_ID,
    systemPrompt:
      getSetting('system_prompt') ??
      'You are a helpful, accurate, and thoughtful AI assistant. Provide clear, detailed, well-structured responses. For code, always use proper markdown code blocks with the language specified.',
  };
}

export function saveSettings(settings: Partial<AppSettings>): void {
  if (settings.openrouterApiKey !== undefined)
    setSetting('openrouter_api_key', settings.openrouterApiKey);
  if (settings.ollamaUrl !== undefined) setSetting('ollama_url', settings.ollamaUrl);
  if (settings.defaultModel !== undefined) setSetting('default_model', settings.defaultModel);
  if (settings.systemPrompt !== undefined) setSetting('system_prompt', settings.systemPrompt);
}
