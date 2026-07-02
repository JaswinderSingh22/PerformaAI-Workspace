import {
  completeWithOpenAI,
  streamCompleteWithOpenAI,
} from './providers/openai.js';
import { withRetry } from './retry.js';
import type {
  CompletionRequest,
  CompletionResponse,
  LLMProviderConfig,
  StreamChunk,
} from './types.js';

export type LLMClientConfig = LLMProviderConfig & {
  defaultModel?: string;
};

export function createLLMClient(config: LLMClientConfig) {
  const defaultModel = config.defaultModel ?? 'gpt-4o-mini';

  return {
    async complete(
      request: Omit<CompletionRequest, 'model'> & { model?: string },
    ): Promise<CompletionResponse> {
      return withRetry(
        () =>
          completeWithOpenAI(config, {
            ...request,
            model: request.model ?? defaultModel,
          }),
        { maxAttempts: 3, baseDelayMs: 1000 },
      );
    },

    streamComplete(
      request: Omit<CompletionRequest, 'model'> & { model?: string },
    ): AsyncGenerator<StreamChunk> {
      return streamCompleteWithOpenAI(config, {
        ...request,
        model: request.model ?? defaultModel,
      });
    },
  };
}
