'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Cpu, Zap, Brain, Code2, MessageSquarePlus } from 'lucide-react';
import { AVAILABLE_MODELS, DEFAULT_MODEL_ID } from '@/lib/models';
import type { AIModel } from '@/types';

const featuredModels = AVAILABLE_MODELS.filter(
  (m) => !m.id.startsWith('ollama:') && m.category !== 'local'
).slice(0, 6);

function CategoryIcon({ category }: { category: AIModel['category'] }) {
  const cls = 'w-4 h-4';
  switch (category) {
    case 'reasoning':
      return <Brain className={cls} />;
    case 'fast':
      return <Zap className={cls} />;
    case 'code':
      return <Code2 className={cls} />;
    default:
      return <Cpu className={cls} />;
  }
}

const providerColors: Record<string, string> = {
  DeepSeek: 'from-blue-600/20 to-indigo-600/20 border-blue-500/30',
  Meta: 'from-sky-600/20 to-blue-600/20 border-sky-500/30',
  'Mistral AI': 'from-orange-600/20 to-amber-600/20 border-orange-500/30',
  Alibaba: 'from-purple-600/20 to-violet-600/20 border-purple-500/30',
  Google: 'from-green-600/20 to-emerald-600/20 border-green-500/30',
};

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function startChat(modelId: string) {
    setLoading(modelId);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelId }),
      });
      const data = await res.json();
      router.push(`/chat/${data.id}`);
    } catch {
      setLoading(null);
    }
  }

  async function startDefaultChat() {
    await startChat(DEFAULT_MODEL_ID);
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Hero */}
      <div className="flex flex-col items-center justify-center pt-16 pb-8 px-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
            <MessageSquarePlus className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-zinc-100">OpenChat</h1>
        </div>
        <p className="text-zinc-400 text-center max-w-md mb-2">
          Chat with the world&apos;s best open-source AI models.
          No limits. 100% free. Completely private.
        </p>
        <p className="text-zinc-500 text-sm text-center mb-8">
          DeepSeek V3 · DeepSeek R1 · Llama 3.3 · Qwen 2.5 · Mistral · and more
        </p>

        <button
          onClick={startDefaultChat}
          disabled={loading !== null}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors disabled:opacity-60"
        >
          <MessageSquarePlus className="w-4 h-4" />
          {loading ? 'Starting...' : 'New Chat with DeepSeek V3'}
        </button>
      </div>

      {/* Model grid */}
      <div className="px-6 pb-10 max-w-4xl mx-auto w-full">
        <h2 className="text-zinc-400 text-sm font-medium uppercase tracking-wider mb-4">
          Choose a model to start
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {featuredModels.map((model) => {
            const gradient =
              providerColors[model.provider] ??
              'from-zinc-700/30 to-zinc-600/30 border-zinc-600/30';
            return (
              <button
                key={model.id}
                onClick={() => startChat(model.id)}
                disabled={loading !== null}
                className={`bg-gradient-to-br ${gradient} border rounded-xl p-4 text-left transition-all hover:scale-[1.02] hover:shadow-lg disabled:opacity-60 group`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2 text-zinc-300">
                    <CategoryIcon category={model.category} />
                    <span className="font-semibold text-sm">{model.name}</span>
                  </div>
                  {model.badge && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-500/20 text-green-400 border border-green-500/30 font-medium">
                      {model.badge}
                    </span>
                  )}
                </div>
                <p className="text-zinc-500 text-xs leading-relaxed">{model.description}</p>
                <div className="flex items-center gap-3 mt-3 text-[11px] text-zinc-600">
                  <span>{model.provider}</span>
                  <span>·</span>
                  <span>
                    {model.contextWindow >= 131072
                      ? '128K ctx'
                      : model.contextWindow >= 65536
                      ? '64K ctx'
                      : model.contextWindow >= 32768
                      ? '32K ctx'
                      : '8K ctx'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Ollama note */}
        <div className="mt-6 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
          <p className="text-zinc-400 text-sm">
            <span className="font-medium text-zinc-300">Running locally?</span> Install{' '}
            <a
              href="https://ollama.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 hover:underline"
            >
              Ollama
            </a>{' '}
            and configure the Ollama URL in Settings to use fully unlimited, private local models.
          </p>
        </div>
      </div>
    </div>
  );
}
