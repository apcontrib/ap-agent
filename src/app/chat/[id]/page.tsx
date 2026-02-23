import { getConversation, getMessages } from '@/lib/db';
import ChatInterface from '@/components/ChatInterface';
import { notFound } from 'next/navigation';
import type { Message } from 'ai';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ChatPage({ params }: PageProps) {
  const { id } = await params;

  const conversation = getConversation(id);
  if (!conversation) notFound();

  const dbMessages = getMessages(id);

  // Convert DB messages to AI SDK Message format
  const initialMessages: Message[] = dbMessages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
  }));

  return (
    <ChatInterface
      conversationId={id}
      initialMessages={initialMessages}
      defaultModel={conversation.model}
    />
  );
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const conversation = getConversation(id);
  return {
    title: conversation ? `${conversation.title} — OpenChat` : 'Chat — OpenChat',
  };
}
