'use client';

import { useState, type FormEvent } from 'react';
import { useChatStream } from '@/hooks/useChatStream';

export default function Home() {
  const { content, status, error, sendMessage, stop } = useChatStream();
  const [input, setInput] = useState('');
  const [submittedPrompt, setSubmittedPrompt] = useState('');

  const isStreaming = status === 'streaming';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (!message || isStreaming) return;
    setSubmittedPrompt(message);
    setInput('');
    void sendMessage(message);
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">PerformaAI Chat</h1>
        <p className="text-sm text-zinc-500">Streaming responses via SSE.</p>
      </header>

      <section className="flex flex-col gap-4">
        {submittedPrompt && (
          <div className="self-end rounded-2xl rounded-br-sm bg-zinc-900 px-4 py-2 text-sm text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900">
            {submittedPrompt}
          </div>
        )}

        {(content || isStreaming) && (
          <div className="self-start whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-zinc-100 px-4 py-2 text-sm text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50">
            {content}
            {isStreaming && <span className="ml-0.5 animate-pulse">▋</span>}
          </div>
        )}

        {error && (
          <div className="self-start rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </div>
        )}
      </section>

      <form onSubmit={handleSubmit} className="mt-auto flex gap-2">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask something…"
          className="flex-1 rounded-full border border-zinc-300 bg-transparent px-4 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700"
        />
        {isStreaming ? (
          <button
            type="button"
            onClick={stop}
            className="rounded-full bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-full bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Send
          </button>
        )}
      </form>
    </main>
  );
}
