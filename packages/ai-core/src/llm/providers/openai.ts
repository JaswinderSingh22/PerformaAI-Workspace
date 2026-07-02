import { LLMError } from '../errors.js';
import { parseOpenAIStream } from '../streaming/parser.js';
import type {
  CompletionRequest,
  CompletionResponse,
  LLMProviderConfig,
  StreamChunk,
} from '../types.js';
import { throwOpenAIError } from './openai-errors.js';

type OpenAIChatResponse = {
  model: string;
  choices: Array<{
    message: { role: string; content: string | null };
    finish_reason: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};

export async function completeWithOpenAI(
  config: LLMProviderConfig,
  request: CompletionRequest,
): Promise<CompletionResponse> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: request.model,
      messages: request.messages,
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 256,
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throwOpenAIError(response.status, errorBody);
  }

  const data = (await response.json()) as OpenAIChatResponse;
  const choice = data.choices[0];

  if (!choice?.message?.content) {
    throw new LLMError(
      'OpenAI returned an empty response',
      'EMPTY_RESPONSE',
      502,
      true,
    );
  }

  return {
    content: choice.message.content,
    model: data.model,
    usage: {
      promptTokens: data.usage?.prompt_tokens ?? 0,
      completionTokens: data.usage?.completion_tokens ?? 0,
      totalTokens: data.usage?.total_tokens ?? 0,
    },
    finishReason: choice.finish_reason,
  };
}

export async function* streamCompleteWithOpenAI(
  config: LLMProviderConfig,
  request: CompletionRequest,
): AsyncGenerator<StreamChunk> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: request.model,
      messages: request.messages,
      temperature: request.temperature ?? 0.7,
      max_tokens: request.maxTokens ?? 256,
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throwOpenAIError(response.status, errorBody);
  }

  if (!response.body) {
    throw new LLMError(
      'OpenAI returned an empty stream',
      'EMPTY_RESPONSE',
      502,
      true,
    );
  }

  yield* parseOpenAIStream(response.body);
}
