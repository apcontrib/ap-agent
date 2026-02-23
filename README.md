# OpenChat — Open Source AI Model Platform (Beta)

A Poe.ai-like chat platform for open source AI models. **Zero npm dependencies.** Starts instantly with `node server.js`.

## Features

- **14+ Open Source Models**: DeepSeek V3, DeepSeek R1, Llama 3.3 70B, Qwen 2.5 72B, Mistral, Gemma and more
- **Streaming Responses**: Real-time token-by-token streaming with stop button
- **No Token Restrictions**: Full context windows (32K–128K tokens)
- **Model Switcher**: Switch models mid-conversation with a dropdown selector
- **Conversation History**: SQLite-like JSON storage — all chats saved locally
- **Markdown Rendering**: Code blocks with syntax highlighting, tables, lists, and more
- **Ollama Support**: Connect to local Ollama instance for truly unlimited, private inference
- **Dark Theme**: Clean, modern dark UI inspired by Poe.ai / Claude.ai
- **Zero Dependencies**: Pure Node.js 22 built-ins + vanilla JS frontend

## Quick Start

### 1. Get an OpenRouter API Key (Free)

1. Go to [openrouter.ai](https://openrouter.ai) and create a free account
2. Navigate to [openrouter.ai/keys](https://openrouter.ai/keys) and create an API key
3. The free tier gives access to all models marked **FREE** with generous rate limits

### 2. Start the Server

```bash
# Set your API key as an env variable (or configure via Settings in the UI)
export OPENROUTER_API_KEY=sk-or-v1-...

# Start the server
node server.js
```

### 3. Open in Browser

Navigate to [http://localhost:3000](http://localhost:3000)

### Alternative: Configure via UI

Start without an API key and configure it through the ⚙ Settings button in the sidebar.

## Available Models

| Model | Provider | Context | Cost |
|-------|----------|---------|------|
| DeepSeek V3 | DeepSeek | 64K | FREE |
| DeepSeek R1 | DeepSeek | 64K | FREE |
| DeepSeek R1 Distill 70B | DeepSeek | 32K | FREE |
| DeepSeek R1 Distill Qwen 32B | DeepSeek | 32K | FREE |
| Llama 3.3 70B | Meta | 128K | FREE |
| Llama 3.1 405B | Meta | 32K | FREE |
| Mistral 7B | Mistral AI | 32K | FREE |
| Mixtral 8x7B | Mistral AI | 32K | FREE |
| Qwen 2.5 72B | Alibaba | 128K | FREE |
| Qwen 2.5 Coder 32B | Alibaba | 32K | FREE |
| Gemma 2 9B | Google | 8K | FREE |
| Gemma 2 27B | Google | 8K | FREE |

## Local Models (Ollama)

For **truly unlimited** inference with no API key:

1. Install [Ollama](https://ollama.com)
2. Pull a model: `ollama pull deepseek-r1:7b`
3. Start Ollama: `ollama serve`
4. In OpenChat Settings, the Ollama URL defaults to `http://localhost:11434`
5. Select any "Local" model from the model dropdown

## Configuration

All settings can be configured via the ⚙ Settings button or as environment variables:

| Setting | Env Var | Default |
|---------|---------|---------|
| OpenRouter API Key | `OPENROUTER_API_KEY` | *(set in Settings)* |
| Ollama URL | — | `http://localhost:11434` |
| Port | `PORT` | `3000` |

## Data Storage

Conversations and settings are stored in `.data/` directory (gitignored):
- `.data/conversations.json` — conversation metadata
- `.data/messages/<id>.json` — per-conversation messages
- `.data/settings.json` — API keys and preferences

## Architecture

```
server.js          — Node.js HTTP server (zero deps, ~300 lines)
  ├── /api/*       — REST API endpoints
  └── /static/*    — Serves public/ directory

public/
  ├── index.html   — SPA shell
  ├── style.css    — Dark theme CSS
  └── app.js       — Vanilla JS app (streaming, markdown, state)
```

## Requirements

- Node.js 22+ (uses built-in `fetch`, `crypto.randomUUID`)
- An OpenRouter API key (free) OR a local Ollama installation
