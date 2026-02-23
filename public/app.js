/**
 * OpenChat Frontend — Vanilla JS SPA
 * No framework dependencies. Works with the Node.js server directly.
 */

'use strict';

// ─── Model Definitions ────────────────────────────────────────────────────────

const MODELS = [
  // DeepSeek
  { id: 'deepseek/deepseek-chat-v3-0324:free', name: 'DeepSeek V3', provider: 'DeepSeek',
    desc: '685B MoE — flagship reasoning & coding model', badge: 'FREE', ctxK: 64, icon: '⚡', category: 'flagship' },
  { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1', provider: 'DeepSeek',
    desc: '671B reasoning with visible chain-of-thought (o1-class)', badge: 'FREE', ctxK: 64, icon: '🧠', category: 'reasoning' },
  { id: 'deepseek/deepseek-r1-distill-llama-70b:free', name: 'DeepSeek R1 Distill 70B', provider: 'DeepSeek',
    desc: 'Reasoning distilled into Llama 70B — fast & accurate', badge: 'FREE', ctxK: 32, icon: '🧠', category: 'reasoning' },
  { id: 'deepseek/deepseek-r1-distill-qwen-32b:free', name: 'DeepSeek R1 Distill Qwen 32B', provider: 'DeepSeek',
    desc: 'Reasoning distilled into Qwen 32B backbone', badge: 'FREE', ctxK: 32, icon: '🧠', category: 'reasoning' },
  // Meta
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B', provider: 'Meta',
    desc: "Meta's latest flagship open-source model, 128K context", badge: 'FREE', ctxK: 128, icon: '🦙', category: 'flagship' },
  { id: 'meta-llama/llama-3.1-405b-instruct:free', name: 'Llama 3.1 405B', provider: 'Meta',
    desc: "Meta's largest open-source model", badge: 'FREE', ctxK: 32, icon: '🦙', category: 'flagship' },
  // Mistral
  { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B', provider: 'Mistral AI',
    desc: 'Fast & efficient 7B — great for quick tasks', badge: 'FREE', ctxK: 32, icon: '🌀', category: 'fast' },
  { id: 'mistralai/mixtral-8x7b-instruct:free', name: 'Mixtral 8x7B', provider: 'Mistral AI',
    desc: 'Sparse MoE — strong multilingual & reasoning', badge: 'FREE', ctxK: 32, icon: '🌀', category: 'flagship' },
  // Alibaba
  { id: 'qwen/qwen-2.5-72b-instruct:free', name: 'Qwen 2.5 72B', provider: 'Alibaba',
    desc: 'Excellent coding & math, 128K context', badge: 'FREE', ctxK: 128, icon: '🔮', category: 'flagship' },
  { id: 'qwen/qwen-2.5-coder-32b-instruct:free', name: 'Qwen 2.5 Coder 32B', provider: 'Alibaba',
    desc: 'State-of-the-art code generation model', badge: 'FREE', ctxK: 32, icon: '💻', category: 'code' },
  // Google
  { id: 'google/gemma-2-9b-it:free', name: 'Gemma 2 9B', provider: 'Google',
    desc: "Google's efficient open-source model", badge: 'FREE', ctxK: 8, icon: '💎', category: 'fast' },
  { id: 'google/gemma-2-27b-it:free', name: 'Gemma 2 27B', provider: 'Google',
    desc: "Google's larger open-source model", badge: 'FREE', ctxK: 8, icon: '💎', category: 'flagship' },
  // Ollama (local)
  { id: 'ollama:deepseek-r1:7b', name: 'DeepSeek R1 7B (Local)', provider: 'Ollama',
    desc: 'Run DeepSeek R1 7B locally — unlimited, private', badge: 'LOCAL', ctxK: 32, icon: '🖥', category: 'local' },
  { id: 'ollama:llama3.3', name: 'Llama 3.3 70B (Local)', provider: 'Ollama',
    desc: 'Local Llama — requires ~40GB RAM', badge: 'LOCAL', ctxK: 128, icon: '🖥', category: 'local' },
  { id: 'ollama:mistral', name: 'Mistral 7B (Local)', provider: 'Ollama',
    desc: 'Fast local Mistral, runs well on CPU', badge: 'LOCAL', ctxK: 32, icon: '🖥', category: 'local' },
];

const DEFAULT_MODEL_ID = 'deepseek/deepseek-chat-v3-0324:free';

function getModel(id) {
  return MODELS.find(m => m.id === id) || MODELS[0];
}

// ─── State ────────────────────────────────────────────────────────────────────

const state = {
  conversations: [],
  currentConvId: null,
  messages: [],       // current conversation messages
  selectedModel: DEFAULT_MODEL_ID,
  isLoading: false,
  abortController: null,
  dropdownOpen: false,
};

// ─── API Helpers ──────────────────────────────────────────────────────────────

async function api(method, path, body) {
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(path, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Markdown Renderer ────────────────────────────────────────────────────────

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function processInline(s) {
  s = escHtml(s);
  // Inline code (protect from further processing)
  s = s.replace(/`([^`\n]+)`/g, (_,c) => `<code class="inline-code">${c}</code>`);
  // Bold+italic
  s = s.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*\n]+?)\*/g, '<em>$1</em>');
  s = s.replace(/__(.+?)__/g, '<strong>$1</strong>');
  s = s.replace(/_([^_\n]+?)_/g, '<em>$1</em>');
  // Links
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  // ~~strikethrough~~
  s = s.replace(/~~(.+?)~~/g, '<del>$1</del>');
  return s;
}

function renderMarkdown(text) {
  if (!text) return '';

  // 1) Extract code blocks before any HTML escaping
  const blocks = [];
  text = text.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const idx = blocks.length;
    const langLabel = lang || 'text';
    const escaped = escHtml(code.trim());
    blocks.push(
      `<div class="code-block">` +
      `<div class="code-header"><span class="code-lang">${langLabel}</span>` +
      `<button class="copy-btn" data-code="${escaped.replace(/"/g,'&quot;')}" onclick="app.copyCode(this)">Copy</button></div>` +
      `<pre><code>${escaped}</code></pre>` +
      `</div>`
    );
    return `\x00CB${idx}\x00`;
  });

  // 2) Process line by line for block-level elements
  const lines = text.split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block placeholder
    const cbMatch = line.match(/^\x00CB(\d+)\x00$/);
    if (cbMatch) {
      out.push(blocks[+cbMatch[1]]);
      i++;
      continue;
    }

    // Empty line
    if (!line.trim()) { i++; continue; }

    // Headers
    const hMatch = line.match(/^(#{1,6}) (.+)/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      out.push(`<h${lvl}>${processInline(hMatch[2])}</h${lvl}>`);
      i++; continue;
    }

    // Horizontal rule
    if (/^[-*]{3,}$/.test(line.trim())) {
      out.push('<hr>'); i++; continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      const bqLines = [];
      while (i < lines.length && lines[i].startsWith('> ')) {
        bqLines.push(processInline(lines[i].slice(2)));
        i++;
      }
      out.push(`<blockquote>${bqLines.join('<br>')}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[*\-] /.test(line)) {
      const items = [];
      while (i < lines.length && /^[*\-] /.test(lines[i])) {
        items.push(`<li>${processInline(lines[i].replace(/^[*\-] /,''))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\. /.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(`<li>${processInline(lines[i].replace(/^\d+\. /,''))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Table (basic): | col | col |
    if (line.includes('|') && i + 1 < lines.length && /^\|[-: |]+\|/.test(lines[i+1])) {
      const rows = [];
      const headerCells = line.split('|').filter(c => c.trim());
      rows.push(`<tr>${headerCells.map(c=>`<th>${processInline(c.trim())}</th>`).join('')}</tr>`);
      i += 2; // skip separator
      while (i < lines.length && lines[i].includes('|')) {
        const cells = lines[i].split('|').filter(c => c.trim());
        rows.push(`<tr>${cells.map(c=>`<td>${processInline(c.trim())}</td>`).join('')}</tr>`);
        i++;
      }
      out.push(`<table>${rows.join('')}</table>`);
      continue;
    }

    // Paragraph: collect lines until block boundary or empty line
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6} |> |[*\-] |\d+\. |[-*]{3,}$|\x00CB)/.test(lines[i]) &&
      !lines[i].includes('|')
    ) {
      paraLines.push(processInline(lines[i]));
      i++;
    }
    if (paraLines.length) {
      out.push(`<p>${paraLines.join('<br>')}</p>`);
    }
  }

  // 3) Restore code block placeholders that may be inside paragraphs
  let html = out.join('\n');
  blocks.forEach((block, idx) => {
    html = html.replace(`\x00CB${idx}\x00`, block);
  });

  return html;
}

// ─── Conversation List Helpers ────────────────────────────────────────────────

function groupByDate(convos) {
  const now = Date.now();
  const day = 86400000;
  const groups = { Today: [], Yesterday: [], 'Last 7 days': [], Older: [] };
  for (const c of convos) {
    const diff = now - c.updatedAt;
    if (diff < day) groups['Today'].push(c);
    else if (diff < 2 * day) groups['Yesterday'].push(c);
    else if (diff < 7 * day) groups['Last 7 days'].push(c);
    else groups['Older'].push(c);
  }
  return groups;
}

// ─── DOM Helpers ──────────────────────────────────────────────────────────────

const $ = id => document.getElementById(id);
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};

function showView(name) {
  $('home-view').style.display = name === 'home' ? 'flex' : 'none';
  $('chat-view').style.display = name === 'chat' ? 'flex' : 'none';
}

// ─── Sidebar Rendering ────────────────────────────────────────────────────────

function renderConversations() {
  const list = $('conversations-list');
  const empty = $('conversations-empty');

  if (!state.conversations.length) {
    list.innerHTML = '';
    list.appendChild(empty);
    empty.style.display = 'flex';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = '';

  const grouped = groupByDate(state.conversations);
  for (const [label, convos] of Object.entries(grouped)) {
    if (!convos.length) continue;
    const groupEl = el('div');
    groupEl.innerHTML = `<div class="conv-group-label">${label}</div>`;
    for (const conv of convos) {
      const model = getModel(conv.model);
      const item = el('div', `conv-item${conv.id === state.currentConvId ? ' active' : ''}`);
      item.innerHTML = `
        <div class="conv-item-text">
          <div class="conv-item-title">${escHtml(conv.title)}</div>
          <div class="conv-item-model">${escHtml(model?.name || conv.model)}</div>
        </div>
        <button class="conv-delete-btn" title="Delete conversation">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
          </svg>
        </button>
      `;
      item.querySelector('.conv-item-text').onclick = () => app.loadConversation(conv.id);
      item.querySelector('.conv-delete-btn').onclick = (e) => {
        e.stopPropagation();
        app.deleteConversation(conv.id);
      };
      groupEl.appendChild(item);
    }
    list.appendChild(groupEl);
  }
}

// ─── Chat Rendering ───────────────────────────────────────────────────────────

function renderMessages() {
  const list = $('messages-list');
  const empty = $('chat-empty');

  if (!state.messages.length) {
    list.innerHTML = '';
    empty.style.display = 'flex';
    return;
  }
  empty.style.display = 'none';

  list.innerHTML = '';
  for (const msg of state.messages) {
    list.appendChild(buildMessageEl(msg, false));
  }
  scrollToBottom();
}

function buildMessageEl(msg, streaming) {
  const isUser = msg.role === 'user';
  const div = el('div', `message ${msg.role}`);
  div.id = `msg-${msg.id}`;

  const avatarSvg = isUser
    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`
    : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="10" rx="2"/><path d="M12 11V7"/><circle cx="12" cy="4" r="2"/><path d="M8 11V9a4 4 0 0 1 8 0v2"/></svg>`;

  div.innerHTML = `
    <div class="msg-avatar ${msg.role}">${avatarSvg}</div>
    <div class="msg-body">
      <div class="msg-role">${isUser ? 'You' : 'Assistant'}</div>
      <div class="msg-content ${isUser ? 'user-text' : 'md-content'}" id="msg-content-${msg.id}">
        ${buildContent(msg, streaming)}
      </div>
    </div>
    <button class="msg-copy-btn" onclick="app.copyMessage('${msg.id}')" title="Copy">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
      </svg>
    </button>
  `;
  return div;
}

function buildContent(msg, streaming) {
  if (msg.role === 'user') return escHtml(msg.content);
  if (streaming && !msg.content) {
    return `<div class="loading-dots"><span></span><span></span><span></span></div>`;
  }
  const html = renderMarkdown(msg.content);
  return streaming ? `<span class="streaming">${html}</span>` : html;
}

function addMessageToUI(msg, streaming) {
  const list = $('messages-list');
  $('chat-empty').style.display = 'none';
  list.appendChild(buildMessageEl(msg, streaming));
  scrollToBottom();
}

function updateStreamingMessage(msgId, content) {
  const contentEl = $(`msg-content-${msgId}`);
  if (!contentEl) return;
  const html = renderMarkdown(content);
  contentEl.innerHTML = `<span class="streaming">${html}</span>`;
  scrollToBottom();
}

function finalizeStreamingMessage(msgId, content) {
  const contentEl = $(`msg-content-${msgId}`);
  if (!contentEl) return;
  contentEl.innerHTML = renderMarkdown(content);
  contentEl.classList.add('md-content');
}

function scrollToBottom() {
  const anchor = $('scroll-anchor');
  anchor?.scrollIntoView({ behavior: 'smooth', block: 'end' });
}

// ─── Model Selector UI ────────────────────────────────────────────────────────

function updateModelSelector() {
  const m = getModel(state.selectedModel);
  $('model-selector-name').textContent = m.name;
  $('model-selector-icon').textContent = m.icon;
  const badge = $('model-selector-badge');
  if (m.badge) {
    badge.textContent = m.badge;
    badge.className = `badge badge-${m.badge.toLowerCase()}`;
    badge.style.display = '';
  } else {
    badge.style.display = 'none';
  }
  const ctxInfo = $('ctx-info');
  if (ctxInfo) ctxInfo.textContent = `${m.ctxK}K ctx · ${m.provider}`;
  const providerName = $('provider-name');
  if (providerName) providerName.textContent = m.provider;
}

function renderModelDropdown() {
  const content = $('model-dropdown-content');
  content.innerHTML = '';

  const providers = [...new Set(MODELS.map(m => m.provider))];
  for (const provider of providers) {
    const models = MODELS.filter(m => m.provider === provider);
    const header = el('div', 'model-group-header', escHtml(provider));
    content.appendChild(header);
    for (const m of models) {
      const opt = el('div', `model-option${m.id === state.selectedModel ? ' selected' : ''}`);
      opt.innerHTML = `
        <div class="model-option-icon">${m.icon}</div>
        <div class="model-option-body">
          <div class="model-option-name">
            ${escHtml(m.name)}
            <span class="badge badge-${m.badge.toLowerCase()}">${m.badge}</span>
          </div>
          <div class="model-option-desc">${escHtml(m.desc)}</div>
          <div class="model-option-ctx">${m.ctxK}K context</div>
        </div>
        ${m.id === state.selectedModel ? '<svg class="model-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
      `;
      opt.onclick = () => app.selectModel(m.id);
      content.appendChild(opt);
    }
  }
}

// ─── Home Page Model Grid ─────────────────────────────────────────────────────

function renderModelGrid() {
  const grid = $('model-grid');
  const featured = MODELS.filter(m => m.category !== 'local').slice(0, 6);

  for (const m of featured) {
    const card = el('button', 'model-card');
    card.innerHTML = `
      <div class="model-card-top">
        <div class="model-card-name">${m.icon} ${escHtml(m.name)}</div>
        <span class="badge badge-${m.badge.toLowerCase()}">${m.badge}</span>
      </div>
      <div class="model-card-desc">${escHtml(m.desc)}</div>
      <div class="model-card-meta">
        <span>${escHtml(m.provider)}</span>
        <span>·</span>
        <span>${m.ctxK}K context</span>
      </div>
    `;
    card.onclick = () => app.newChatWithModel(m.id);
    grid.appendChild(card);
  }
}

// ─── Settings ─────────────────────────────────────────────────────────────────

async function loadSettingsIntoModal() {
  try {
    const s = await api('GET', '/api/settings');
    $('settings-apikey').value = s.openrouterApiKey || '';
    $('settings-ollama').value = s.ollamaUrl || 'http://localhost:11434';
    $('settings-system-prompt').value = s.systemPrompt || '';

    // Populate default model select
    const sel = $('settings-default-model');
    sel.innerHTML = '';
    const cloudOpt = document.createElement('optgroup');
    cloudOpt.label = 'Cloud Models (OpenRouter)';
    const localOpt = document.createElement('optgroup');
    localOpt.label = 'Local Models (Ollama)';
    for (const m of MODELS) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `${m.name} — ${m.provider}`;
      if (m.isFree || m.badge === 'FREE') opt.textContent += ' (FREE)';
      opt.selected = m.id === (s.defaultModel || DEFAULT_MODEL_ID);
      if (m.category === 'local') localOpt.appendChild(opt);
      else cloudOpt.appendChild(opt);
    }
    sel.appendChild(cloudOpt);
    sel.appendChild(localOpt);
  } catch (e) {
    console.error('Failed to load settings', e);
  }
}

// ─── Main App Object ──────────────────────────────────────────────────────────

const app = {

  // ── Initialization ───────────────────────────────────────────────────────

  async init() {
    renderModelGrid();
    renderModelDropdown();
    updateModelSelector();
    renderPromptSuggestions();
    await this.refreshConversations();

    // Start polling for sidebar updates every 3s
    setInterval(() => this.refreshConversations(), 3000);

    // Focus input when available
    document.addEventListener('keydown', (e) => {
      if (
        e.key !== 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey &&
        e.target === document.body
      ) {
        $('message-input')?.focus();
      }
    });

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
      if (state.dropdownOpen && !e.target.closest('#model-selector-wrapper') && !e.target.closest('#model-dropdown')) {
        this.closeModelDropdown();
      }
    });
  },

  // ── Conversations ────────────────────────────────────────────────────────

  async refreshConversations() {
    try {
      state.conversations = await api('GET', '/api/conversations');
      renderConversations();
    } catch {/* ignore polling errors */}
  },

  async newChat() {
    await this.newChatWithModel(state.selectedModel);
  },

  async newChatWithModel(modelId) {
    const btn = $('btn-new-chat');
    if (btn) { btn.disabled = true; btn.textContent = 'Creating…'; }
    try {
      const conv = await api('POST', '/api/conversations', { model: modelId });
      state.conversations.unshift(conv);
      await this.loadConversation(conv.id, modelId);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> New Chat`;
      }
    }
  },

  async loadConversation(id, modelOverride) {
    try {
      const data = await api('GET', `/api/conversations/${id}`);
      state.currentConvId = id;
      state.messages = data.messages || [];
      state.selectedModel = modelOverride || data.model || DEFAULT_MODEL_ID;
      updateModelSelector();
      renderMessages();
      renderConversations();
      showView('chat');
      updateChatEmptyState();
      this.clearError();
      const input = $('message-input');
      if (input) { input.value = ''; this.autoResize(input); input.focus(); }
    } catch (e) {
      this.showError('Failed to load conversation: ' + e.message);
    }
  },

  async deleteConversation(id) {
    try {
      await api('DELETE', `/api/conversations/${id}`);
      state.conversations = state.conversations.filter(c => c.id !== id);
      if (state.currentConvId === id) {
        state.currentConvId = null;
        state.messages = [];
        showView('home');
      }
      renderConversations();
    } catch (e) {
      this.showError('Failed to delete: ' + e.message);
    }
  },

  // ── Chat ─────────────────────────────────────────────────────────────────

  async sendMessage() {
    if (state.isLoading) return;
    const input = $('message-input');
    const content = input.value.trim();
    if (!content) return;

    input.value = '';
    this.autoResize(input);
    this.clearError();

    // Add user message to UI
    const userMsg = {
      id: 'u-' + Date.now(),
      role: 'user',
      content,
      createdAt: Date.now(),
    };
    state.messages.push(userMsg);
    addMessageToUI(userMsg, false);

    // Placeholder assistant message
    const assistantId = 'a-' + Date.now();
    const assistantMsg = { id: assistantId, role: 'assistant', content: '', createdAt: Date.now() };
    state.messages.push(assistantMsg);
    addMessageToUI(assistantMsg, true);

    // Build messages array for API
    const apiMessages = state.messages
      .filter(m => m.id !== assistantId)
      .map(m => ({ role: m.role, content: m.content }));

    state.isLoading = true;
    this.setLoadingUI(true);

    state.abortController = new AbortController();
    let fullContent = '';

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          model: state.selectedModel,
          conversationId: state.currentConvId,
        }),
        signal: state.abortController.signal,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(err.error || `HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buf += decoder.decode(value, { stream: true });

        // Process complete SSE lines (separated by \n)
        let newline;
        while ((newline = buf.indexOf('\n')) !== -1) {
          const line = buf.slice(0, newline).trim();
          buf = buf.slice(newline + 1);
          if (!line || !line.startsWith('data: ')) continue;

          const data = line.slice(6);
          if (data === '[DONE]') {
            finalizeStreamingMessage(assistantId, fullContent);
            const idx = state.messages.findIndex(m => m.id === assistantId);
            if (idx !== -1) state.messages[idx].content = fullContent;
            return;
          }

          try {
            const parsed = JSON.parse(data);
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.content) {
              fullContent += parsed.content;
              updateStreamingMessage(assistantId, fullContent);
            }
          } catch (parseErr) {
            if (parseErr.message !== 'Unexpected token') {
              throw parseErr;
            }
          }
        }
      }

      // Stream ended without explicit [DONE]
      finalizeStreamingMessage(assistantId, fullContent);
      const idx = state.messages.findIndex(m => m.id === assistantId);
      if (idx !== -1) state.messages[idx].content = fullContent;

    } catch (err) {
      if (err.name === 'AbortError') {
        finalizeStreamingMessage(assistantId, fullContent || '*(stopped)*');
      } else {
        // Remove assistant placeholder on error
        const msgEl = $(`msg-${assistantId}`);
        if (msgEl) msgEl.remove();
        state.messages = state.messages.filter(m => m.id !== assistantId);
        this.showError(err.message);
      }
    } finally {
      state.isLoading = false;
      state.abortController = null;
      this.setLoadingUI(false);
      await this.refreshConversations();
    }
  },

  stopStreaming() {
    if (state.abortController) {
      state.abortController.abort();
    }
  },

  setLoadingUI(loading) {
    const input = $('message-input');
    const sendBtn = $('btn-send');
    const stopBtn = $('btn-stop');
    if (input) input.disabled = loading;
    if (sendBtn) sendBtn.style.display = loading ? 'none' : 'flex';
    if (stopBtn) stopBtn.style.display = loading ? 'flex' : 'none';
  },

  // ── Model Selector ───────────────────────────────────────────────────────

  toggleModelDropdown(e) {
    e.stopPropagation();
    if (state.isLoading) return;
    if (state.dropdownOpen) {
      this.closeModelDropdown();
    } else {
      renderModelDropdown();
      $('model-dropdown').style.display = 'block';
      $('model-chevron').classList.add('open');
      state.dropdownOpen = true;
    }
  },

  closeModelDropdown() {
    $('model-dropdown').style.display = 'none';
    $('model-chevron').classList.remove('open');
    state.dropdownOpen = false;
  },

  async selectModel(modelId) {
    state.selectedModel = modelId;
    updateModelSelector();
    this.closeModelDropdown();
    if (state.currentConvId) {
      await api('PATCH', `/api/conversations/${state.currentConvId}`, { model: modelId }).catch(()=>{});
    }
  },

  // ── Settings ─────────────────────────────────────────────────────────────

  async openSettings() {
    $('settings-overlay').style.display = 'flex';
    await loadSettingsIntoModal();
  },

  closeSettings() {
    $('settings-overlay').style.display = 'none';
  },

  closeSettingsIfOutside(e) {
    if (e.target === $('settings-overlay')) this.closeSettings();
  },

  async saveSettings() {
    const btn = $('btn-save-settings');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      await api('POST', '/api/settings', {
        openrouterApiKey: $('settings-apikey').value.trim(),
        ollamaUrl: $('settings-ollama').value.trim(),
        defaultModel: $('settings-default-model').value,
        systemPrompt: $('settings-system-prompt').value.trim(),
      });
      btn.classList.add('saved');
      btn.innerHTML = '✓ Saved!';
      setTimeout(() => this.closeSettings(), 1200);
    } catch (e) {
      this.showError('Failed to save settings: ' + e.message);
    } finally {
      setTimeout(() => {
        btn.disabled = false;
        btn.classList.remove('saved');
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> Save Settings`;
      }, 1500);
    }
  },

  toggleKeyVisibility() {
    const input = $('settings-apikey');
    input.type = input.type === 'password' ? 'text' : 'password';
  },

  // ── Copy Helpers ─────────────────────────────────────────────────────────

  copyCode(btn) {
    const code = btn.dataset.code || btn.nextElementSibling?.querySelector('code')?.textContent || '';
    const text = code.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');
    navigator.clipboard.writeText(text).then(() => {
      const orig = btn.textContent;
      btn.textContent = '✓ Copied!';
      setTimeout(() => (btn.textContent = orig), 2000);
    }).catch(() => {});
  },

  copyMessage(msgId) {
    const msg = state.messages.find(m => m.id === msgId);
    if (msg) {
      navigator.clipboard.writeText(msg.content).catch(() => {});
    }
  },

  // ── Error Handling ───────────────────────────────────────────────────────

  showError(msg) {
    $('error-msg').textContent = msg;
    $('error-bar').style.display = 'flex';
  },

  clearError() {
    $('error-bar').style.display = 'none';
  },

  // ── Input helpers ────────────────────────────────────────────────────────

  handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!state.isLoading) this.sendMessage();
    }
  },

  autoResize(ta) {
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  },
};

// ─── Prompt Suggestions ───────────────────────────────────────────────────────

const SUGGESTIONS = [
  'Explain quantum computing in simple terms',
  'Write a Python script to parse JSON from a URL',
  'What are the key differences between React and Vue?',
  'Help me debug this TypeScript error',
];

function renderPromptSuggestions() {
  const container = $('prompt-suggestions');
  for (const s of SUGGESTIONS) {
    const btn = el('button', 'prompt-suggestion', escHtml(s));
    btn.onclick = () => {
      const input = $('message-input');
      if (input) {
        input.value = s;
        input.focus();
        app.autoResize(input);
      }
    };
    container.appendChild(btn);
  }
}

function updateChatEmptyState() {
  const m = getModel(state.selectedModel);
  const titleEl = $('chat-empty-title');
  const descEl = $('chat-empty-desc');
  if (titleEl) titleEl.textContent = `Chat with ${m.name}`;
  if (descEl) descEl.textContent = m.desc;
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => app.init());
