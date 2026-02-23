export interface DBMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  model: string;
  createdAt: number;
  updatedAt: number;
}

export interface AIModel {
  id: string;
  name: string;
  provider: string;
  description: string;
  contextWindow: number;
  isFree: boolean;
  category: 'flagship' | 'reasoning' | 'fast' | 'code' | 'local';
  badge?: string;
}

export interface AppSettings {
  openrouterApiKey: string;
  ollamaUrl: string;
  defaultModel: string;
  systemPrompt: string;
}
