'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  MessageSquarePlus,
  Trash2,
  Settings,
  MessageSquare,
  ChevronRight,
} from 'lucide-react';
import clsx from 'clsx';
import SettingsModal from './SettingsModal';
import type { Conversation } from '@/types';
import { getModelById } from '@/lib/models';

function groupConversationsByDate(convos: Conversation[]) {
  const now = Date.now();
  const oneDayMs = 86400000;
  const groups: Record<string, Conversation[]> = {
    Today: [],
    Yesterday: [],
    'Last 7 days': [],
    Older: [],
  };

  for (const c of convos) {
    const diff = now - c.updatedAt;
    if (diff < oneDayMs) groups['Today'].push(c);
    else if (diff < 2 * oneDayMs) groups['Yesterday'].push(c);
    else if (diff < 7 * oneDayMs) groups['Last 7 days'].push(c);
    else groups['Older'].push(c);
  }

  return groups;
}

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch {
      // ignore network errors
    }
  }, []);

  useEffect(() => {
    fetchConversations();
    // Poll for updates every 3 seconds
    const interval = setInterval(fetchConversations, 3000);
    return () => clearInterval(interval);
  }, [fetchConversations]);

  async function createNewChat() {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      await fetchConversations();
      router.push(`/chat/${data.id}`);
    } finally {
      setCreating(false);
    }
  }

  async function deleteConversation(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    e.preventDefault();
    setDeleting(id);
    try {
      await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (pathname === `/chat/${id}`) {
        router.push('/');
      }
    } finally {
      setDeleting(null);
    }
  }

  const currentId = pathname.startsWith('/chat/') ? pathname.split('/')[2] : null;
  const grouped = groupConversationsByDate(conversations);

  return (
    <>
      <aside className="w-[260px] shrink-0 h-full flex flex-col bg-zinc-900 border-r border-zinc-800">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-zinc-800">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-zinc-100 text-base">OpenChat</span>
          <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
            BETA
          </span>
        </div>

        {/* New Chat Button */}
        <div className="px-3 pt-3 pb-2">
          <button
            onClick={createNewChat}
            disabled={creating}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            <MessageSquarePlus className="w-4 h-4" />
            {creating ? 'Creating…' : 'New Chat'}
          </button>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto px-2 py-1">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-zinc-600 text-xs text-center px-4">
              <MessageSquare className="w-8 h-8 mb-2 opacity-30" />
              No conversations yet.
              <br />
              Start a new chat above!
            </div>
          ) : (
            Object.entries(grouped).map(([label, convos]) => {
              if (!convos.length) return null;
              return (
                <div key={label} className="mb-2">
                  <div className="px-2 py-1.5 text-[10px] text-zinc-600 font-medium uppercase tracking-wider">
                    {label}
                  </div>
                  {convos.map((c) => {
                    const isActive = c.id === currentId;
                    const model = getModelById(c.model);
                    return (
                      <div
                        key={c.id}
                        onClick={() => router.push(`/chat/${c.id}`)}
                        className={clsx(
                          'group flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer sidebar-item relative',
                          isActive
                            ? 'bg-indigo-600/20 text-zinc-100'
                            : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                        )}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm truncate leading-tight">{c.title}</p>
                          {model && (
                            <p className="text-[10px] text-zinc-600 truncate mt-0.5">
                              {model.name}
                            </p>
                          )}
                        </div>
                        {isActive && (
                          <ChevronRight className="w-3 h-3 text-indigo-400 shrink-0" />
                        )}
                        <button
                          onClick={(e) => deleteConversation(e, c.id)}
                          disabled={deleting === c.id}
                          className={clsx(
                            'absolute right-2 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity',
                            'hover:bg-red-500/20 hover:text-red-400 text-zinc-500',
                            isActive && 'opacity-100'
                          )}
                          title="Delete conversation"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-800 px-3 py-3">
          <button
            onClick={() => setSettingsOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors text-sm"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </aside>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
