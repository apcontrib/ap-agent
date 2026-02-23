'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Cpu, Zap, Brain, Code2, Server } from 'lucide-react';
import { AVAILABLE_MODELS, formatContextWindow } from '@/lib/models';
import type { AIModel } from '@/types';
import clsx from 'clsx';

interface ModelSelectorProps {
  value: string;
  onChange: (modelId: string) => void;
  disabled?: boolean;
}

const providerOrder = ['DeepSeek', 'Meta', 'Mistral AI', 'Alibaba', 'Google', 'Ollama'];

function CategoryIcon({ category, size = 14 }: { category: AIModel['category']; size?: number }) {
  const cls = `w-[${size}px] h-[${size}px]`;
  switch (category) {
    case 'reasoning':
      return <Brain className={cls} style={{ width: size, height: size }} />;
    case 'fast':
      return <Zap className={cls} style={{ width: size, height: size }} />;
    case 'code':
      return <Code2 className={cls} style={{ width: size, height: size }} />;
    case 'local':
      return <Server className={cls} style={{ width: size, height: size }} />;
    default:
      return <Cpu className={cls} style={{ width: size, height: size }} />;
  }
}

const badgeColors: Record<string, string> = {
  FREE: 'bg-green-500/15 text-green-400 border-green-500/30',
  LOCAL: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
};

export default function ModelSelector({ value, onChange, disabled }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedModel = AVAILABLE_MODELS.find((m) => m.id === value);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Group models by provider in desired order
  const grouped = providerOrder.reduce<Record<string, AIModel[]>>((acc, provider) => {
    const models = AVAILABLE_MODELS.filter((m) => m.provider === provider);
    if (models.length) acc[provider] = models;
    return acc;
  }, {});

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setOpen((o) => !o)}
        disabled={disabled}
        className={clsx(
          'flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-sm font-medium text-zinc-200',
          'hover:bg-zinc-700 hover:border-zinc-600 transition-colors',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          open && 'bg-zinc-700 border-zinc-600'
        )}
      >
        {selectedModel && <CategoryIcon category={selectedModel.category} size={14} />}
        <span className="max-w-[180px] truncate">
          {selectedModel?.name ?? 'Select model'}
        </span>
        {selectedModel?.badge && (
          <span
            className={clsx(
              'text-[10px] px-1.5 py-0.5 rounded border font-medium',
              badgeColors[selectedModel.badge] ?? 'bg-zinc-700 text-zinc-400 border-zinc-600'
            )}
          >
            {selectedModel.badge}
          </span>
        )}
        <ChevronDown
          className={clsx('w-3.5 h-3.5 text-zinc-400 transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl z-50 overflow-hidden max-h-[70vh] overflow-y-auto">
          {Object.entries(grouped).map(([provider, models]) => (
            <div key={provider}>
              <div className="px-3 py-2 text-[11px] text-zinc-500 font-medium uppercase tracking-wider sticky top-0 bg-zinc-900 border-b border-zinc-800">
                {provider}
              </div>
              {models.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => {
                    onChange(model.id);
                    setOpen(false);
                  }}
                  className={clsx(
                    'w-full flex items-start gap-3 px-3 py-2.5 text-left transition-colors',
                    'hover:bg-zinc-800',
                    value === model.id && 'bg-indigo-600/10'
                  )}
                >
                  <div className="mt-0.5 text-zinc-400">
                    <CategoryIcon category={model.category} size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={clsx(
                          'text-sm font-medium',
                          value === model.id ? 'text-indigo-300' : 'text-zinc-200'
                        )}
                      >
                        {model.name}
                      </span>
                      {model.badge && (
                        <span
                          className={clsx(
                            'text-[10px] px-1 py-0.5 rounded border',
                            badgeColors[model.badge] ?? 'bg-zinc-700 text-zinc-400 border-zinc-600'
                          )}
                        >
                          {model.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                      {model.description}
                    </p>
                    <span className="text-[10px] text-zinc-600 mt-0.5 block">
                      {formatContextWindow(model.contextWindow)} context
                    </span>
                  </div>
                  {value === model.id && (
                    <Check className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
