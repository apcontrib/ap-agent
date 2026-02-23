'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useChat } from 'ai/react';
import { Send, Square, AlertCircle, Sparkles } from 'lucide-react';
import type { Message } from 'ai';
import clsx from 'clsx';
import MessageBubble from './MessageBubble';
import ModelSelector from './ModelSelector';
import { getModelById } from '@/lib/models';

interface ChatInterfaceProps {
  conversationId: string;
  initialMessages: Message[];
  defaultModel: string;
}

export default function ChatInterface({
  conversationId,
  initialMessages,
  defaultModel,
}: ChatInterfaceProps) {
  const [selectedModel, setSelectedModel] = useState(defaultModel);
  const [apiError, setApiError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prevConvId = useRef(conversationId);

  const { messages, input, handleInputChange, handleSubmit, isLoading, stop, error, setInput } =
    useChat({
      api: '/api/chat',
      initialMessages,
      body: {
        model: selectedModel,
        conversationId,
      },
      onError: (err) => {
        setApiError(err.message);
      },
      onFinish: () => {
        setApiError(null);
      },
    });

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Reset error on conversation change
  useEffect(() => {
    if (prevConvId.current !== conversationId) {
      prevConvId.current = conversationId;
      setApiError(null);
    }
  }, [conversationId]);

  // Auto-resize textarea
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    handleInputChange(e);
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 200) + 'px';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        handleFormSubmit(e as unknown as React.FormEvent);
      }
    }
  };

  const handleFormSubmit = useCallback(
    (e: React.FormEvent) => {
      setApiError(null);
      handleSubmit(e);
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    },
    [handleSubmit]
  );

  const handleModelChange = async (modelId: string) => {
    setSelectedModel(modelId);
    // Persist model change to DB
    await fetch(`/api/conversations/${conversationId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelId }),
    });
  };

  const currentModel = getModelById(selectedModel);
  const isEmpty = messages.length === 0;

  // Example prompts for empty state
  const examplePrompts = [
    'Explain quantum computing in simple terms',
    'Write a Python script to scrape a website',
    'What are the differences between React and Vue?',
    'Create a meal plan for the week',
  ];

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm">
        <ModelSelector value={selectedModel} onChange={handleModelChange} disabled={isLoading} />
        {currentModel && (
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            {currentModel.isFree && (
              <span className="text-green-500 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Free
              </span>
            )}
            <span>
              {currentModel.contextWindow >= 131072
                ? '128K'
                : currentModel.contextWindow >= 65536
                ? '64K'
                : currentModel.contextWindow >= 32768
                ? '32K'
                : '8K'}{' '}
              ctx
            </span>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {isEmpty ? (
          // Empty state
          <div className="flex flex-col items-center justify-center h-full px-6 pb-20">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-indigo-400" />
            </div>
            <h2 className="text-xl font-semibold text-zinc-200 mb-1">
              Chat with {currentModel?.name ?? 'AI'}
            </h2>
            <p className="text-zinc-500 text-sm text-center mb-8 max-w-sm">
              {currentModel?.description ?? 'Ask anything — no token limits.'}
            </p>
            {/* Example prompts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {examplePrompts.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => {
                    setInput(prompt);
                    textareaRef.current?.focus();
                  }}
                  className="text-left px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200 text-sm transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-2">
            {messages.map((msg, i) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isStreaming={isLoading && i === messages.length - 1 && msg.role === 'assistant'}
              />
            ))}
            {/* Loading bubble when waiting for first token */}
            {isLoading && messages[messages.length - 1]?.role === 'user' && (
              <MessageBubble
                message={{ id: '__loading__', role: 'assistant', content: '' }}
                isStreaming={true}
              />
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Error bar */}
      {(apiError || error) && (
        <div className="mx-4 mb-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2 text-sm text-red-400">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{apiError || error?.message}</span>
        </div>
      )}

      {/* Input area */}
      <div className="px-4 pb-4 pt-2 border-t border-zinc-800 bg-zinc-900/30">
        <div className="max-w-3xl mx-auto">
          <form
            onSubmit={handleFormSubmit}
            className={clsx(
              'flex items-end gap-2 p-3 rounded-2xl border transition-colors',
              'bg-zinc-900 border-zinc-700 focus-within:border-indigo-500/60'
            )}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${currentModel?.name ?? 'AI'}… (Enter to send, Shift+Enter for newline)`}
              rows={1}
              disabled={isLoading}
              className={clsx(
                'flex-1 bg-transparent text-zinc-100 placeholder-zinc-600 text-sm resize-none',
                'focus:outline-none min-h-[24px] max-h-[200px] py-0.5 disabled:opacity-60'
              )}
              style={{ lineHeight: '1.5' }}
            />
            {isLoading ? (
              <button
                type="button"
                onClick={stop}
                className="shrink-0 w-8 h-8 rounded-lg bg-red-600/80 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                title="Stop generating"
              >
                <Square className="w-3.5 h-3.5 fill-white" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className={clsx(
                  'shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors',
                  input.trim()
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                )}
                title="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
          <p className="text-[11px] text-zinc-700 text-center mt-2">
            Using {currentModel?.provider} · Open source · Responses may be inaccurate
          </p>
        </div>
      </div>
    </div>
  );
}
