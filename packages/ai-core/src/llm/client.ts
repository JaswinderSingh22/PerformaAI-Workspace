import { completeWithOpenAI } from './providers/openai';
import type { CompletionRequest, CompletionResponse, LLMProviderConfig } from './types'

export type LLMClientConfig = LLMProviderConfig & {
  defaultModel?: string;
};

export function createLLMClient(config: LLMClientConfig) {
  const defaultModel = config.defaultModel ?? 'gpt-4o-mini';

  return {
    async complete(
      request: Omit<CompletionRequest, 'model'> & { model?: string },
    ): Promise<CompletionResponse> {
      return completeWithOpenAI(config, {
        ...request,
        model: request.model ?? defaultModel,
      });
    },
  };
}