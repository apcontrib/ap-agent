'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check, Bot, User } from 'lucide-react';
import clsx from 'clsx';
import type { Message } from 'ai';

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button onClick={handleCopy} className="copy-btn" title="Copy code">
      {copied ? <Check className="w-3 h-3 inline" /> : <Copy className="w-3 h-3 inline" />}
      {' '}{copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

function CopyMessageButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  async function handleCopy() {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button
      onClick={handleCopy}
      className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded hover:bg-zinc-700 text-zinc-500 hover:text-zinc-300"
      title="Copy message"
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

export default function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const content = message.content;

  return (
    <div
      className={clsx(
        'group flex gap-3 px-4 py-4 rounded-xl',
        isUser
          ? 'bg-zinc-800/60 border border-zinc-700/50'
          : 'bg-transparent'
      )}
    >
      {/* Avatar */}
      <div
        className={clsx(
          'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
          isUser ? 'bg-indigo-600' : 'bg-zinc-700'
        )}
      >
        {isUser ? (
          <User className="w-4 h-4 text-white" />
        ) : (
          <Bot className="w-4 h-4 text-zinc-300" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold text-zinc-400">
            {isUser ? 'You' : 'Assistant'}
          </span>
        </div>

        {isUser ? (
          // User messages: plain text with whitespace preserved
          <div className="text-zinc-100 text-sm leading-relaxed whitespace-pre-wrap">
            {content}
          </div>
        ) : isStreaming && !content ? (
          // Loading state
          <div className="flex items-center gap-1 py-1">
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0ms]" />
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:300ms]" />
          </div>
        ) : (
          // Assistant messages: rendered markdown
          <div className={clsx('prose prose-sm max-w-none text-zinc-100', isStreaming && content && 'streaming-cursor')}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                code({ inline, className, children, ...props }: any) {
                  const match = /language-(\w+)/.exec(className || '');
                  const codeStr = String(children).replace(/\n$/, '');
                  if (!inline && match) {
                    return (
                      <div className="code-block-wrapper not-prose my-3">
                        <div className="code-block-header">
                          <span>{match[1]}</span>
                          <CopyButton text={codeStr} />
                        </div>
                        <SyntaxHighlighter
                          style={oneDark}
                          language={match[1]}
                          PreTag="div"
                          customStyle={{
                            margin: 0,
                            borderRadius: 0,
                            background: '#18181b',
                            padding: '14px 16px',
                            fontSize: '13px',
                            lineHeight: '1.5',
                          }}
                          {...props}
                        >
                          {codeStr}
                        </SyntaxHighlighter>
                      </div>
                    );
                  }
                  // Inline code
                  return (
                    <code
                      className="px-1.5 py-0.5 rounded text-xs font-mono bg-zinc-800 text-violet-300 border border-zinc-700"
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
                pre({ children }) {
                  return <>{children}</>;
                },
                a({ href, children }) {
                  return (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2"
                    >
                      {children}
                    </a>
                  );
                },
                // Style table
                table({ children }) {
                  return (
                    <div className="overflow-x-auto my-3">
                      <table className="text-sm border-collapse w-full">{children}</table>
                    </div>
                  );
                },
              }}
            >
              {content}
            </ReactMarkdown>
          </div>
        )}
      </div>

      {/* Copy button (for non-streaming messages) */}
      {!isStreaming && content && (
        <div className="shrink-0">
          <CopyMessageButton content={content} />
        </div>
      )}
    </div>
  );
}
