export type Role = 'system' | 'user' | 'assistant';

export type Message = {
  role: Role;
  content: string;
};

export type CompletionRequest = {
  model: string;
  messages: Message[];
  temperature?: number;
  maxTokens?: number;
};

export type CompletionResponse = {
  content: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason: string | null;
};

export type StreamChunk = {
  content: string;
  done: boolean;
  model?: string;
  finishReason?: string | null;
};

export type LLMProviderConfig = {
  apiKey: string;
};