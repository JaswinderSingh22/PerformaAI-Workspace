export type LLMErrorCode =
  | 'INVALID_REQUEST'
  | 'AUTHENTICATION'
  | 'RATE_LIMIT'
  | 'PROVIDER_ERROR'
  | 'EMPTY_RESPONSE'
  | 'UNKNOWN';

export class LLMError extends Error {
  constructor(
    message: string,
    public readonly code: LLMErrorCode,
    public readonly statusCode?: number,
    public readonly retryable: boolean = false,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'LLMError';
  }
}

export class LLMRateLimitError extends LLMError {
  constructor(message: string, public readonly retryAfterMs?: number) {
    super(message, 'RATE_LIMIT', 429, true);
    this.name = 'LLMRateLimitError';
  }
}