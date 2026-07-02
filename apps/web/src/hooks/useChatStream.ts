'use client';

import { useCallback, useRef, useState } from 'react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/**
 * Wire contract for a single Server-Sent Events (SSE) frame from
 * `POST /chat/stream`. This mirrors `StreamChunk` in `@ai-workspace/ai-core`
 * plus the error frame the controller emits. Kept local for now; hoist into
 * `@ai-workspace/shared` once a second consumer needs it.
 */
type StreamFrame =
  | { content: string; done: boolean; model?: string; finishReason?: string | null }
  | { error: string; done: true };

export type StreamStatus = 'idle' | 'streaming' | 'done' | 'error';

export type UseChatStream = {
  content: string;
  status: StreamStatus;
  error: string | null;
  sendMessage: (message: string) => Promise<void>;
  stop: () => void;
};

function isErrorFrame(frame: StreamFrame): frame is { error: string; done: true } {
  return 'error' in frame;
}

export function useChatStream(): UseChatStream {
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<StreamStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  // Held in a ref (not state) because aborting must not trigger a re-render,
  // and we need the latest controller synchronously inside async callbacks.
  const abortRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const sendMessage = useCallback(async (message: string) => {
    const trimmed = message.trim();
    if (!trimmed) return;

    // Cancel any in-flight stream before starting a new one.
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setContent('');
    setError(null);
    setStatus('streaming');

    try {
      const response = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      // Network chunks do not align with SSE frames, so we accumulate bytes
      // and only process complete frames (delimited by a blank line).
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        // The final segment may be a partial frame; keep it for the next read.
        buffer = frames.pop() ?? '';

        for (const raw of frames) {
          const line = raw.trim();
          if (!line.startsWith('data:')) continue;

          const payload = line.slice('data:'.length).trim();
          if (!payload) continue;

          const frame = JSON.parse(payload) as StreamFrame;

          if (isErrorFrame(frame)) {
            setError(frame.error);
            setStatus('error');
            return;
          }

          if (frame.content) {
            // Functional updater avoids appending onto a stale closure value.
            setContent((prev) => prev + frame.content);
          }

          if (frame.done) {
            setStatus('done');
            return;
          }
        }
      }

      setStatus('done');
    } catch (err) {
      // An abort is a deliberate user/lifecycle action, not a failure.
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unknown error');
      setStatus('error');
    }
  }, []);

  return { content, status, error, sendMessage, stop };
}
