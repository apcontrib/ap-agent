import type { AIModel } from '@/types';

export const AVAILABLE_MODELS: AIModel[] = [
  // DeepSeek models - the flagship open source series
  {
    id: 'deepseek/deepseek-chat-v3-0324:free',
    name: 'DeepSeek V3',
    provider: 'DeepSeek',
    description: '685B MoE model — strongest open-source coder & reasoner',
    contextWindow: 65536,
    isFree: true,
    category: 'flagship',
    badge: 'FREE',
  },
  {
    id: 'deepseek/deepseek-r1:free',
    name: 'DeepSeek R1',
    provider: 'DeepSeek',
    description: '671B reasoning model with chain-of-thought (o1-level)',
    contextWindow: 65536,
    isFree: true,
    category: 'reasoning',
    badge: 'FREE',
  },
  {
    id: 'deepseek/deepseek-r1-distill-llama-70b:free',
    name: 'DeepSeek R1 Distill 70B',
    provider: 'DeepSeek',
    description: 'Distilled reasoning model — fast & efficient',
    contextWindow: 32768,
    isFree: true,
    category: 'reasoning',
    badge: 'FREE',
  },
  {
    id: 'deepseek/deepseek-r1-distill-qwen-32b:free',
    name: 'DeepSeek R1 Distill Qwen 32B',
    provider: 'DeepSeek',
    description: 'Reasoning distilled into Qwen 32B backbone',
    contextWindow: 32768,
    isFree: true,
    category: 'reasoning',
    badge: 'FREE',
  },
  // Meta Llama
  {
    id: 'meta-llama/llama-3.3-70b-instruct:free',
    name: 'Llama 3.3 70B',
    provider: 'Meta',
    description: 'Meta\'s latest flagship open-source model, 128K context',
    contextWindow: 131072,
    isFree: true,
    category: 'flagship',
    badge: 'FREE',
  },
  {
    id: 'meta-llama/llama-3.1-405b-instruct:free',
    name: 'Llama 3.1 405B',
    provider: 'Meta',
    description: 'Meta\'s largest open-source model',
    contextWindow: 32768,
    isFree: true,
    category: 'flagship',
    badge: 'FREE',
  },
  // Mistral
  {
    id: 'mistralai/mistral-7b-instruct:free',
    name: 'Mistral 7B',
    provider: 'Mistral AI',
    description: 'Fast, efficient 7B model — great for quick tasks',
    contextWindow: 32768,
    isFree: true,
    category: 'fast',
    badge: 'FREE',
  },
  {
    id: 'mistralai/mixtral-8x7b-instruct:free',
    name: 'Mixtral 8x7B',
    provider: 'Mistral AI',
    description: 'Sparse MoE model — strong multilingual reasoning',
    contextWindow: 32768,
    isFree: true,
    category: 'flagship',
    badge: 'FREE',
  },
  // Qwen
  {
    id: 'qwen/qwen-2.5-72b-instruct:free',
    name: 'Qwen 2.5 72B',
    provider: 'Alibaba',
    description: 'Alibaba\'s flagship model — excellent at coding & math',
    contextWindow: 131072,
    isFree: true,
    category: 'flagship',
    badge: 'FREE',
  },
  {
    id: 'qwen/qwen-2.5-coder-32b-instruct:free',
    name: 'Qwen 2.5 Coder 32B',
    provider: 'Alibaba',
    description: 'Specialized coding model — state-of-the-art code gen',
    contextWindow: 32768,
    isFree: true,
    category: 'code',
    badge: 'FREE',
  },
  // Google
  {
    id: 'google/gemma-2-9b-it:free',
    name: 'Gemma 2 9B',
    provider: 'Google',
    description: 'Google\'s efficient open-source model',
    contextWindow: 8192,
    isFree: true,
    category: 'fast',
    badge: 'FREE',
  },
  {
    id: 'google/gemma-2-27b-it:free',
    name: 'Gemma 2 27B',
    provider: 'Google',
    description: 'Google\'s larger open-source model',
    contextWindow: 8192,
    isFree: true,
    category: 'flagship',
    badge: 'FREE',
  },
  // Ollama local
  {
    id: 'ollama:deepseek-r1:7b',
    name: 'DeepSeek R1 7B (Local)',
    provider: 'Ollama',
    description: 'Run DeepSeek R1 7B locally — unlimited & private',
    contextWindow: 32768,
    isFree: true,
    category: 'local',
    badge: 'LOCAL',
  },
  {
    id: 'ollama:llama3.3',
    name: 'Llama 3.3 70B (Local)',
    provider: 'Ollama',
    description: 'Run Llama 3.3 locally — requires ~40GB RAM',
    contextWindow: 131072,
    isFree: true,
    category: 'local',
    badge: 'LOCAL',
  },
  {
    id: 'ollama:mistral',
    name: 'Mistral 7B (Local)',
    provider: 'Ollama',
    description: 'Run Mistral locally — fast on CPU',
    contextWindow: 32768,
    isFree: true,
    category: 'local',
    badge: 'LOCAL',
  },
];

export const DEFAULT_MODEL_ID = 'deepseek/deepseek-chat-v3-0324:free';

export function getModelById(id: string): AIModel | undefined {
  return AVAILABLE_MODELS.find((m) => m.id === id);
}

export function getModelsByProvider(): Record<string, AIModel[]> {
  return AVAILABLE_MODELS.reduce<Record<string, AIModel[]>>((acc, model) => {
    if (!acc[model.provider]) acc[model.provider] = [];
    acc[model.provider].push(model);
    return acc;
  }, {});
}

export function formatContextWindow(tokens: number): string {
  if (tokens >= 131072) return '128K';
  if (tokens >= 65536) return '64K';
  if (tokens >= 32768) return '32K';
  if (tokens >= 8192) return '8K';
  return `${Math.round(tokens / 1000)}K`;
}
