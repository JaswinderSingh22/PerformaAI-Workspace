import type { StreamChunk } from '../types.js';

type OpenAIStreamChunk = {
  model?: string;
  choices?: Array<{
    delta?: { content?: string | null };
    finish_reason?: string | null;
  }>;
};

export async function* parseOpenAIStream(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<StreamChunk> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) {
          continue;
        }

        const payload = trimmed.slice(6);
        if (payload === '[DONE]') {
          yield { content: '', done: true };
          return;
        }

        let parsed: OpenAIStreamChunk;
        try {
          parsed = JSON.parse(payload) as OpenAIStreamChunk;
        } catch {
          continue;
        }

        const choice = parsed.choices?.[0];
        if (!choice) {
          continue;
        }

        const content = choice.delta?.content ?? '';
        const finishReason = choice.finish_reason ?? null;

        if (content) {
          yield {
            content,
            done: false,
            model: parsed.model,
            finishReason,
          };
        }

        if (finishReason) {
          yield {
            content: '',
            done: true,
            model: parsed.model,
            finishReason,
          };
          return;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
