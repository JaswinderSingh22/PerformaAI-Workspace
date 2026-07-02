import { LLMError, LLMRateLimitError } from '../errors.js';

type OpenAIErrorResponse = {
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
};

export function throwOpenAIError(status: number, body: string): never {
  let parsed: OpenAIErrorResponse = {};
  try {
    parsed = JSON.parse(body) as OpenAIErrorResponse;
  } catch {
    // keep empty parsed
  }

  const message = parsed.error?.message ?? body ?? 'Unknown OpenAI error';

  switch (status) {
    case 400:
      throw new LLMError(message, 'INVALID_REQUEST', 400, false);
    case 401:
      throw new LLMError(message, 'AUTHENTICATION', 401, false);
    case 429: {
      throw new LLMRateLimitError(message);
    }
    case 500:
    case 502:
    case 503:
      throw new LLMError(message, 'PROVIDER_ERROR', status, true);
    default:
      throw new LLMError(message, 'UNKNOWN', status, status >= 500);
  }
}
