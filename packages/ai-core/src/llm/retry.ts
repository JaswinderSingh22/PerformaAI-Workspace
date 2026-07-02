import { LLMError } from './errors.js';

export type RetryOptions = {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
};

function getDelayMs(attempt: number, options: RetryOptions): number {
  const base = options.baseDelayMs ?? 1000;
  const max = options.maxDelayMs ?? 8000;
  const delay = base * Math.pow(2, attempt - 1);
  return Math.min(delay, max);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      const retryable =
        error instanceof LLMError && error.retryable === true;

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }

      const delayMs = getDelayMs(attempt, options);
      await sleep(delayMs);
    }
  }

  throw lastError;
}
