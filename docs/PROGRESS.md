# PerformaAI Workspace — Progress Checklist

Quick-reference roadmap. Any chat can read this file to get context fast.
For deep concept notes and Q&A, see `docs/learning/LEARNING.md`.

**Status legend:** ✅ done · 🔄 in progress · ⬜ not started

**Current focus:** M3.4 — Frontend streaming UI

---

## Project Snapshot

- **What:** Learning-first, production-oriented AI chat workspace
- **Repo:** `JaswinderSingh22/PerformaAI-Workspace`
- **Stack:** npm workspaces monorepo
  - `apps/web` — Next.js (port 3000)
  - `apps/api` — NestJS (port 3001)
  - `packages/ai-core` — framework-free LLM logic
  - `packages/shared` — shared TypeScript types
- **Model:** OpenAI `gpt-4o-mini` (raw `fetch`, no SDK yet)

---

## Phase 0 — Foundation

- [x] ✅ Monorepo scaffold (npm workspaces)
- [x] ✅ NestJS API + `GET /health`
- [x] ✅ Next.js web app (default scaffold)
- [x] ✅ Shared types package (`@ai-workspace/shared`)
- [x] ✅ `ai-core` package (framework-free)
- [x] ✅ Env config via `@nestjs/config`
- [x] ✅ Architecture decision record (ADR 001)

## Phase 1 — LLM Fundamentals

- [x] ✅ M1.1 — LLM concepts (training vs inference)
- [x] ✅ M1.2 — First API call (`POST /chat/complete`)
- [x] ✅ M1.3 — Error handling, retries, typed errors

## Phase 2 — Prompt Engineering

- [x] ✅ M2.1 — Prompt concepts (system/user/assistant, few-shot, CoT)
- [x] ✅ M2.2 — Prompt builder + versioned system prompt in `ai-core`

## Phase 3 — Streaming

- [x] ✅ M3 — Backend streaming (`POST /chat/stream`, SSE, manual parser)
- [ ] 🔄 M3.4 — Frontend streaming UI (Next.js + fetch ReadableStream)

## Phase 4 — Tokenization & Context Windows

- [ ] ⬜ M4.1 — Tokens & context window concepts
- [ ] ⬜ M4.2 — Token counter in `ai-core`
- [ ] ⬜ M4.3 — Context manager (sliding window, truncation)
- [ ] ⬜ M4.4 — Token usage indicator in UI

## Phase 5 — Persistence

- [ ] ⬜ M5.1 — Prisma schema (`User`, `Conversation`, `Message`)
- [ ] ⬜ M5.2 — Conversation CRUD (list/create/delete)
- [ ] ⬜ M5.3 — Save messages on stream end
- [ ] ⬜ M5.4 — Conversation history sidebar

## Phase 6 — Multi-turn Chat (V1 capstone)

- [ ] ⬜ M6.1 — Load history → build prompt → stream
- [ ] ⬜ M6.2 — Context manager in production path
- [ ] ⬜ M6.3 — Regenerate / edit message (stretch)
- [ ] ⬜ M6.4 — V1 retrospective doc

---

## Beyond V1 (future phases)

- [ ] ⬜ V2 — Embeddings, vector database, RAG
- [ ] ⬜ V3 — Tool calling, single agent
- [ ] ⬜ V4 — MCP (Model Context Protocol), memory strategies
- [ ] ⬜ V5 — Multi-agent systems, Redis, queues
- [ ] ⬜ V6 — Docker, observability, production deployment

---

## Key Conventions (read before coding)

- AI logic lives ONLY in `packages/ai-core` (never in controllers or React)
- `ai-core` uses `nodenext` → relative imports need `.js` extensions
- After editing `ai-core`, rebuild it (`npm run build -w @ai-workspace/ai-core`) or run watch (`npm run dev -w @ai-workspace/ai-core`) — stale `dist` causes false IDE type errors
- Dev = separate terminals per package (root `npm run dev` blocks on watch)
- Secrets only in `apps/api/.env` (gitignored); `.env.example` has empty placeholders

---

*Update the status boxes as milestones complete. Keep this file short — details go in `docs/learning/LEARNING.md`.*
