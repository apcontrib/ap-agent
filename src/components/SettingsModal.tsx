'use client';

import { useState, useEffect } from 'react';
import { X, Key, Server, Cpu, MessageSquare, ExternalLink, Eye, EyeOff, Save } from 'lucide-react';
import { AVAILABLE_MODELS } from '@/lib/models';
import clsx from 'clsx';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [defaultModel, setDefaultModel] = useState('deepseek/deepseek-chat-v3-0324:free');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setLoading(true);
      fetch('/api/settings')
        .then((r) => r.json())
        .then((data) => {
          setApiKey(data.openrouterApiKey ?? '');
          setOllamaUrl(data.ollamaUrl ?? 'http://localhost:11434');
          setDefaultModel(data.defaultModel ?? 'deepseek/deepseek-chat-v3-0324:free');
          setSystemPrompt(data.systemPrompt ?? '');
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [open]);

  async function handleSave() {
    setSaving(true);
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ openrouterApiKey: apiKey, ollamaUrl, defaultModel, systemPrompt }),
      });
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 1000);
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  const cloudModels = AVAILABLE_MODELS.filter((m) => m.category !== 'local');
  const localModels = AVAILABLE_MODELS.filter((m) => m.category === 'local');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-zinc-900 border border-zinc-700 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <h2 className="text-lg font-semibold text-zinc-100">Settings</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-zinc-500">Loading…</div>
          ) : (
            <>
              {/* OpenRouter API Key */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Key className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-sm font-semibold text-zinc-200">OpenRouter API Key</h3>
                </div>
                <p className="text-xs text-zinc-500 mb-3">
                  Required for cloud models (DeepSeek, Llama, Mistral, etc.).{' '}
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-400 hover:underline inline-flex items-center gap-1"
                  >
                    Get free key <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-or-v1-..."
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </section>

              {/* Ollama URL */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Server className="w-4 h-4 text-purple-400" />
                  <h3 className="text-sm font-semibold text-zinc-200">Ollama URL (Local)</h3>
                </div>
                <p className="text-xs text-zinc-500 mb-3">
                  For running models locally with{' '}
                  <a
                    href="https://ollama.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-400 hover:underline"
                  >
                    Ollama
                  </a>
                  . No API key needed — fully unlimited.
                </p>
                <input
                  type="url"
                  value={ollamaUrl}
                  onChange={(e) => setOllamaUrl(e.target.value)}
                  placeholder="http://localhost:11434"
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </section>

              {/* Default Model */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <Cpu className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-semibold text-zinc-200">Default Model</h3>
                </div>
                <select
                  value={defaultModel}
                  onChange={(e) => setDefaultModel(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <optgroup label="Cloud Models (OpenRouter)">
                    {cloudModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.provider}){m.isFree ? ' — FREE' : ''}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Local Models (Ollama)">
                    {localModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </section>

              {/* System Prompt */}
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <MessageSquare className="w-4 h-4 text-green-400" />
                  <h3 className="text-sm font-semibold text-zinc-200">System Prompt</h3>
                </div>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={4}
                  placeholder="You are a helpful AI assistant..."
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className={clsx(
              'flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-colors',
              saved
                ? 'bg-green-600 text-white'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-60'
            )}
          >
            <Save className="w-3.5 h-3.5" />
            {saved ? 'Saved!' : saving ? 'Saving…' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
