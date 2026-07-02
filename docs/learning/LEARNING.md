# AI Workspace — Learning Journal

A living document of concepts, decisions, and interview-style Q&A as we build the project.

**Last updated:** 2026-07-02  
**Current milestone:** M3 complete → next: M3.4 Frontend streaming UI

---

## How to use this file

- New concepts get added after each milestone
- **Q&A** sections are for interview prep
- **Glossary** at the bottom lists abbreviations with full forms
- Code paths point to where we implemented each idea

---

## Phase 0 — Foundation (Monorepo Scaffold)

### What we built

- npm workspaces monorepo (`apps/web`, `apps/api`, `packages/ai-core`, `packages/shared`)
- NestJS API with `GET /health`
- Next.js web app (default scaffold)
- Shared TypeScript types (`HealthStatus` in `@ai-workspace/shared`)
- Architecture decision record: `docs/architecture/001-monorepo-structure.md`

### Concepts

#### Monorepo

**What:** One Git repository containing multiple apps and shared packages.

**Why:** Share types between frontend and backend without publishing npm packages. Easier refactors as the AI pipeline grows.

**When to use:** Small teams, learning projects, tightly coupled frontend + backend + AI logic.

**When NOT to use:** Large orgs with independent release cycles per service (polyrepo may be better).

**Production use:** Vercel, Google, and most startups use monorepos (often with Turborepo or Nx).

---

#### npm Workspaces

**What:** npm (Node Package Manager) feature that links local packages under `apps/*` and `packages/*`.

**Why:** Single `npm install` at root. Packages reference each other with `"@ai-workspace/shared": "*"`.

**Key command:**

```bash
npm run build -w @ai-workspace/shared   # -w = workspace
```

---

#### Layer boundaries

| Layer | Location | Responsibility |
|-------|----------|----------------|
| Frontend | `apps/web` | UI only — no LLM calls |
| API | `apps/api` | HTTP, validation, orchestration |
| AI logic | `packages/ai-core` | LLM calls, prompts, tokens (framework-free) |
| Shared types | `packages/shared` | Contracts between web and api |

**Rule:** AI logic never goes in React components or NestJS controllers.

---

#### TypeScript (TS) config — `nodenext`

**Problem:** `"moduleResolution": "node"` is deprecated in TS 6+.

**Fix:** Use paired settings:

```json
"module": "nodenext",
"moduleResolution": "nodenext"
```

**Rule:** All package source code lives under `src/` (e.g. `packages/ai-core/src/`, not `packages/ai-core/llm/`).

When using `nodenext`, relative imports inside workspace packages should use runtime-compatible `.js` extensions:

```typescript
import { withRetry } from './retry.js';
```

---

#### Environment variables

| File | Purpose | Committed? |
|------|---------|------------|
| `apps/api/.env` | Real secrets (API keys) | No (gitignored) |
| `.env.example` | Template showing required vars | Yes |

**NestJS does NOT load `.env` automatically.** We use `@nestjs/config`:

```typescript
ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' })
```

---

### Phase 0 — Q&A

**Q: Why separate `ai-core` from the NestJS API?**  
A: So AI logic is testable without HTTP, reusable outside NestJS (CLI scripts, workers), and not coupled to a web framework. Mirrors how AI startups structure code.

**Q: Why port 3001 for API and 3000 for web?**  
A: Both can't bind to the same port locally. Next.js defaults to 3000.

**Q: What is an ADR (Architecture Decision Record)?**  
A: A short doc explaining a structural choice, the alternatives considered, and the consequences. Helps future you (and interviewers) understand *why*.

**Q: What is DI (Dependency Injection) in NestJS?**  
A: NestJS creates and injects classes (services, controllers) for you. `ChatController` receives `ChatService` via constructor — you don't `new ChatService()` yourself.

---

## Phase 1 — LLM Fundamentals

---

### M1.1 — What is an LLM?

#### What it is

An **LLM (Large Language Model)** is a neural network trained on massive text data to predict the next **token** (word piece). You send text in → it generates text out.

Examples: GPT-4o, Claude, Gemini, Llama.

It does **not** store facts like a database. It learned statistical patterns and generates plausible continuations.

#### Training vs inference

| Phase | What | Who |
|-------|------|-----|
| **Training** | Model learns from billions of examples | OpenAI, Anthropic, Meta |
| **Inference** | You send a prompt, model generates a response | Your app via API |

We only do **inference** — call a trained model through HTTP (Hypertext Transfer Protocol).

#### When to use an LLM

- Open-ended text generation (chat, summaries)
- Tasks describable in natural language
- Flexible behavior without training a custom model

#### When NOT to use an LLM

- Exact math or counting (unreliable)
- Real-time factual data (use RAG or a database — later)
- Strict deterministic logic (use regular code)
- High-stakes decisions without human review

---

### M1.2 — First LLM API Call

#### What we built

```
packages/ai-core/src/llm/
  types.ts              → Message, CompletionRequest, CompletionResponse
  client.ts             → createLLMClient()
  providers/openai.ts   → raw fetch to OpenAI

apps/api/src/chat/
  chat.controller.ts    → POST /chat/complete
  chat.service.ts       → builds messages, calls ai-core
```

#### Request flow (when you hit the API)

```
curl POST /chat/complete
  → ChatController (validate message)
  → ChatService (build messages array)
  → ai-core client (add default model)
  → openai.ts (fetch to api.openai.com/v1/chat/completions)
  → OpenAI runs inference
  → Response parsed → JSON back to client
```

#### Message roles

| Role | Purpose | Example |
|------|---------|---------|
| **system** | Rules, persona, constraints | "You are a helpful assistant." |
| **user** | Human input | "What is an LLM?" |
| **assistant** | Model's previous replies | Used in multi-turn history (later) |

#### Key API fields

| Field | Purpose |
|-------|---------|
| `model` | Which model (quality vs cost vs speed) |
| `messages` | Conversation array (system + user + assistant) |
| `temperature` | Randomness (0 = focused, 1 = creative) |
| `max_tokens` | Max length of the response |

#### Model alias vs model snapshot

In `ChatService`, we configure:

```typescript
defaultModel: 'gpt-4o-mini'
```

That value is a **model alias**. It is the friendly model name our app sends to OpenAI.

OpenAI may return a more specific model in the response:

```json
"model": "gpt-4o-mini-2024-07-18"
```

That value is the **resolved model snapshot** — the exact dated version that handled the request.

Flow:

```text
ChatService defaultModel
  → ai-core fills missing request.model with "gpt-4o-mini"
  → openai.ts sends "gpt-4o-mini" to OpenAI
  → OpenAI resolves alias to "gpt-4o-mini-2024-07-18"
  → openai.ts returns data.model from the provider response
  → API response shows the concrete snapshot
```

Why this matters:

- Aliases are convenient for development because the provider can keep them updated.
- Snapshots are better for production-critical workflows because behavior is more reproducible.

**Why raw `fetch` instead of OpenAI SDK?**  
To see the exact HTTP request/response before any library abstraction. LangChain/SDK makes sense *after* you understand what's underneath.

---

### M1.2 — Q&A

**Q: What is the difference between training and inference?**  
A: Training builds the model from data (expensive, done by providers). Inference runs the trained model on your prompt (what our app does, paid per token).

**Q: Why call the LLM from `ai-core` instead of the controller?**  
A: Separation of concerns. Controllers handle HTTP; `ai-core` handles AI. Easier to test, swap providers, and reuse in non-HTTP contexts.

**Q: What are tokens?**  
A: Chunks of text the model reads/writes. Billing unit for LLM APIs. ~1 token ≈ 4 characters in English. Covered in depth in M4.

**Q: What is a DTO (Data Transfer Object)?**  
A: A class/shape defining the API request body. Our `CompleteChatDto` requires `{ message: string }`.

**Q: Why does NestJS not load `.env` by default?**  
A: Node.js has no built-in `.env` support. You must use `@nestjs/config` or `dotenv` explicitly.

**Q: Why did we send `gpt-4o-mini` but receive `gpt-4o-mini-2024-07-18`?**  
A: `gpt-4o-mini` is an alias. OpenAI resolves it to a concrete snapshot and returns the exact model version that ran the request.

---

### M1.3 — Error Handling, Retries & Rate Limits

#### What we built

```
packages/ai-core/src/llm/
  errors.ts             → LLMError, LLMRateLimitError (typed errors)
  retry.ts              → withRetry() with exponential backoff
  providers/openai-errors.ts → parse OpenAI HTTP errors

apps/api/src/chat/
  chat.exceptions.ts    → mapLLMErrorToHttp()
  chat.controller.ts    → try/catch wraps service call
```

#### HTTP status codes — retry or not?

| Status | Meaning | Retry? |
|--------|---------|--------|
| **400** | Bad request (invalid payload) | No — fix the code |
| **401** | Invalid API key | No — fix config |
| **403** | Forbidden (no model access) | No |
| **429** | Rate limit exceeded | **Yes** — after delay |
| **500/502/503** | Provider outage | **Yes** — with backoff |

#### Exponential backoff

```
Attempt 1 → fails (429) → wait 1s
Attempt 2 → fails (429) → wait 2s
Attempt 3 → succeeds (or throw)
```

Formula: `delay = baseDelay * 2^(attempt - 1)`, capped at `maxDelayMs`.

**Why not retry immediately?** Hammering a failing API makes outages worse and wastes money.

#### Two types of rate limits

1. **Provider rate limits (OpenAI)** — they throttle you → retry/backoff (M1.3)
2. **Your app's rate limits** — you throttle users → Redis/gateway (later)

#### Typed errors vs generic `Error`

```typescript
// Before (M1.2)
throw new Error(`OpenAI API error (${status}): ${body}`);

// After (M1.3)
throw new LLMRateLimitError(message);  // code: 'RATE_LIMIT', retryable: true
```

Typed errors let the API layer map to correct HTTP status codes (429, 503, 401).

#### `withRetry` pattern

```typescript
return withRetry(
  () => completeWithOpenAI(config, request),  // arrow function — called on each attempt
  { maxAttempts: 3, baseDelayMs: 1000 },
);
```

The arrow function `() => ...` is critical — it delays execution until `withRetry` is ready to attempt.

#### NestJS 429 handling

NestJS has no `TooManyRequestsException`. Use:

```typescript
new HttpException(message, HttpStatus.TOO_MANY_REQUESTS)
```

---

### M1.3 — Q&A

**Q: Which HTTP status codes should you retry vs not retry?**  
A: Retry 429 and 5xx (transient). Don't retry 400, 401, 403 (client/config errors).

**Q: What is exponential backoff?**  
A: Increasing wait time between retries (1s → 2s → 4s). Prevents overwhelming a failing service.

**Q: Why put retry logic in `ai-core` instead of the controller?**  
A: Retry is AI-provider concern, not HTTP concern. Any consumer of `ai-core` (API, CLI, worker) gets retries automatically.

**Q: What's the difference between OpenAI rate limits and your app's rate limits?**  
A: OpenAI limits how many requests *you* can make to their API. Your app limits how many requests *each user* can make to you.

**Q: Why use typed errors instead of parsing error strings?**  
A: Type-safe, testable, and reliable mapping to HTTP codes. Strings break when provider error formats change.

**Q: Why did ESLint complain about `instanceof LLMError` across packages?**  
A: TypeScript-eslint sometimes can't resolve types across workspace packages with `nodenext` resolution. Fix: use a local type guard checking `error instanceof Error && 'code' in error`.

---

## Phase 2 — Prompt Engineering

### What it is

**Prompt engineering** = designing input text so the LLM behaves as you want.

We already do this — the system message in `ChatService`:

```typescript
{ role: 'system', content: 'You are a helpful assistant in an AI workspace.' }
```

### Techniques

| Technique | What | When |
|-----------|------|------|
| **System prompt** | Set behavior/persona once | Every product |
| **Few-shot** | Example Q&A pairs in the prompt | Format-sensitive tasks (JSON output) |
| **Chain-of-thought (CoT)** | "Think step by step" | Reasoning — costs more tokens |
| **Template variables** | `"Summarize: {{text}}"` | Reusable prompts |

### When NOT to over-engineer

- Simple chat → good system prompt is enough
- Don't add few-shot unless the model keeps failing without it
- Don't use CoT for factual lookups → use RAG (Retrieval-Augmented Generation) later

### M2.2 — Prompt Builder

#### What we built

```
packages/ai-core/src/prompts/
  templates.ts  → WORKSPACE_SYSTEM_PROMPT_V1
  builder.ts    → buildWorkspacePrompt()

apps/api/src/chat/chat.service.ts
  → uses buildWorkspacePrompt({ userMessage })
```

#### Why we moved prompts into `ai-core`

Before M2.2, `ChatService` built the message array directly. That worked, but it mixed API orchestration with prompt logic.

After M2.2:

- `apps/api` validates input and calls the AI layer.
- `packages/ai-core` owns prompt construction.
- prompts can be versioned, tested, reused, and changed without touching controller logic.

#### Prompt versioning

`WORKSPACE_SYSTEM_PROMPT_V1` is intentionally versioned.

Prompt changes can alter product behavior, so teams often treat prompts like code:

- track changes in Git
- version important prompts
- compare output quality between versions
- roll back if a new prompt hurts behavior

#### Prompt builder flow

```text
ChatService.complete(userMessage)
  → buildWorkspacePrompt({ userMessage })
  → returns Message[]
  → llm.complete({ messages })
  → OpenAI receives system + user messages
```

---

### M2.2 Troubleshooting — ESLint unsafe errors across workspace packages

#### Exact issue

After adding `buildWorkspacePrompt()` in `packages/ai-core` and importing it into `apps/api`, Cursor showed these ESLint warnings in `chat.service.ts`:

```text
Unsafe assignment of an error typed value.
eslint@typescript-eslint/no-unsafe-assignment

Unsafe call of a type that could not be resolved.
eslint@typescript-eslint/no-unsafe-call

(alias) buildWorkspacePrompt(input: WorkspacePromptInput): Message[]
import buildWorkspacePrompt
```

The TypeScript build could pass, but the IDE still showed unsafe-call warnings because ESLint could not reliably resolve the type of `buildWorkspacePrompt` from the workspace package.

#### Why it happened

This was a monorepo TypeScript + ESLint resolution problem, not a problem with the prompt builder logic.

Our API imports from a local workspace package:

```typescript
import { createLLMClient, buildWorkspacePrompt } from '@ai-workspace/ai-core';
```

In a monorepo, the API project, ESLint, TypeScript, and Cursor all need to agree on how to resolve `@ai-workspace/ai-core`.

The issue came from a few details interacting:

- `apps/api` uses `nodenext` module resolution.
- `packages/ai-core` is a local npm workspace package.
- ESLint's type-aware rules need a TypeScript project that includes both the API and referenced workspace packages.
- Generated declaration files under `dist/` need import paths that `nodenext` can follow.
- Cursor's ESLint extension also needs the correct working directory in a monorepo.

Because ESLint could not fully resolve the imported function type, it treated the import as an internal "error typed" value. Then calling it looked unsafe.

#### Incorrect fix we tried

We tried adding `paths` in `apps/api/tsconfig.json` to point directly at `packages/ai-core/src/index.ts`.

That caused new TypeScript errors:

```text
File 'packages/ai-core/src/index.ts' is not under 'rootDir' 'apps/api'.
The common source directory of 'tsconfig.json' is '../..'.
Option 'baseUrl' is deprecated and will stop functioning in TypeScript 7.0.
```

Why this was wrong:

- It made the API project compile package source files as if they belonged to the API.
- It expanded the API compile boundary outside `apps/api`.
- It introduced `baseUrl`, which TypeScript 7.0 is deprecating.

Lesson: for this repo, do not use API `paths` to point at package source files.

#### Final fix

The fix was to make the workspace packages and ESLint config agree with `nodenext` module resolution.

1. Keep `apps/api/tsconfig.json` clean:

```json
{
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext"
  },
  "references": [
    { "path": "../../packages/ai-core" },
    { "path": "../../packages/shared" }
  ]
}
```

2. Keep package `tsconfig.json` files buildable as composite projects:

```json
{
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "composite": true
  }
}
```

3. Add `.js` extensions to relative imports inside `packages/ai-core/src` because `nodenext` expects runtime-compatible import paths:

```typescript
// Before
import { withRetry } from './retry';

// After
import { withRetry } from './retry.js';
```

This makes generated `.d.ts` files contain resolvable paths like:

```typescript
export { buildWorkspacePrompt } from './prompts/builder.js';
```

4. Add package `exports` fields so consumers can resolve package entry points cleanly:

```json
{
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "require": "./dist/index.js",
      "import": "./dist/index.js",
      "default": "./dist/index.js"
    }
  }
}
```

5. Create an API-specific ESLint TypeScript config:

```json
{
  "extends": "./tsconfig.json",
  "include": ["src/**/*.ts", "test/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

File: `apps/api/tsconfig.eslint.json`

6. Point ESLint at all relevant TypeScript projects:

```javascript
parserOptions: {
  project: [
    './tsconfig.eslint.json',
    '../../packages/ai-core/tsconfig.json',
    '../../packages/shared/tsconfig.json',
  ],
  tsconfigRootDir: import.meta.dirname,
}
```

File: `apps/api/eslint.config.mjs`

7. Tell Cursor/VS Code how to run ESLint in the monorepo:

```json
{
  "eslint.workingDirectories": [
    { "directory": "apps/api", "changeProcessCWD": true },
    { "directory": "apps/web", "changeProcessCWD": true }
  ],
  "typescript.tsdk": "node_modules/typescript/lib",
  "typescript.enablePromptUseWorkspaceTsdk": true
}
```

File: `.vscode/settings.json`

#### Verification

Run:

```bash
npm run build -w @ai-workspace/ai-core
npm run build -w @ai-workspace/api
cd apps/api && npx eslint src/chat/chat.service.ts
```

Expected result:

- TypeScript build passes
- ESLint prints no errors
- Cursor warnings clear after restarting the TypeScript server or reloading the window

#### Important lesson

In TypeScript monorepos, code can be correct while the IDE still reports unsafe types if ESLint cannot resolve workspace package types.

Fix the project/module resolution setup instead of weakening types, using `any`, or disabling ESLint rules.

---

### Phase 2 — Q&A (preview)

**Q: What is the difference between system, user, and assistant messages?**  
A: System = rules/persona. User = human input. Assistant = model's prior replies (for multi-turn context).

**Q: Why version prompts (v1, v2)?**  
A: Same reason as versioning code — track changes, roll back, A/B test behavior.

**Q: What is RAG?**  
A: Retrieval-Augmented Generation — fetch relevant documents, inject into prompt so the model answers from your data. Phase V2.

---

## Phase 3 — Streaming

### M3 — Streaming Responses (SSE)

#### What it is

**Streaming** sends model output token-by-token instead of waiting for the full response.

**SSE (Server-Sent Events)** = one-way stream from server to client over HTTP (Hypertext Transfer Protocol).

**TTFT (Time To First Token)** = how long until the user sees the first word. Streaming improves perceived speed even when total time is similar.

#### What we built

```
packages/ai-core/src/llm/
  streaming/parser.ts       → parseOpenAIStream() — manual SSE line parsing
  providers/openai.ts       → streamCompleteWithOpenAI() with stream: true
  client.ts                 → streamComplete()
  types.ts                  → StreamChunk

apps/api/src/chat/
  chat.controller.ts        → POST /chat/stream (SSE)
  chat.service.ts           → stream() method
```

#### Blocking vs streaming flow

| | `/chat/complete` | `/chat/stream` |
|--|------------------|----------------|
| OpenAI flag | default (blocking) | `stream: true` |
| Response | one JSON object | many SSE `data:` lines |
| Parser | `response.json()` | manual line parser |
| UX | wait → full text | text appears live |

#### OpenAI stream format

```
data: {"choices":[{"delta":{"content":"Hello"}}]}

data: {"choices":[{"delta":{"content":" world"}}]}

data: [DONE]
```

Our parser:

1. Reads `response.body` as a stream
2. Splits on newlines
3. Parses lines starting with `data: `
4. Extracts `choices[0].delta.content`
5. Yields `StreamChunk` objects
6. Stops on `[DONE]`

#### NestJS SSE endpoint

```typescript
res.setHeader('Content-Type', 'text/event-stream');
for await (const chunk of this.chatService.stream(message)) {
  res.write(`data: ${JSON.stringify(chunk)}\n\n`);
}
```

#### Test command

```bash
curl -N -X POST http://localhost:3001/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"message": "Count from 1 to 5"}'
```

`-N` disables curl buffering so tokens appear live.

---

### M3 — Q&A

**Q: Why SSE instead of WebSockets for LLM chat?**  
A: LLM streaming is one-way (server → client). SSE is simpler over HTTP and enough for token streaming.

**Q: Why no retry on streaming in M3?**  
A: Retrying a half-finished stream is complex. Blocking calls use retry; streams fail fast and surface errors to the client.

**Q: What is a delta in OpenAI streaming?**  
A: The incremental piece of text in each chunk (`delta.content`), not the full message so far.

---

### M3 Troubleshooting — stale `dist` causes false ESLint "unsafe" errors

#### Exact issue

After editing `ai-core` (adding `streamComplete`), Cursor showed unsafe-type warnings on `this.llm.streamComplete(...)` and `chunk.done`:

```text
Unsafe return of a value of type error.  @typescript-eslint/no-unsafe-return
Unsafe call of a type that could not be resolved.  @typescript-eslint/no-unsafe-call
Unsafe member access .done on a type that cannot be resolved.  @typescript-eslint/no-unsafe-member-access
```

The command line was clean (`npx eslint ... → exit 0`). Only the IDE showed errors.

#### Why it happened

`apps/api` imports `@ai-workspace/ai-core` and reads its types from the built `packages/ai-core/dist/*.d.ts`, not from `src`.

When we edit `ai-core/src` but do not rebuild, `dist` is stale. The IDE then type-checks the API against outdated or inconsistent declarations, so it treats the imported members as unresolved ("error typed").

This is not a code bug. It is a build/sync + IDE cache problem.

#### The fix (no code change)

Rebuild `ai-core` so `dist` matches `src`, then refresh the IDE type cache:

```bash
rm -rf packages/ai-core/dist packages/ai-core/tsconfig.tsbuildinfo
npm run build -w @ai-workspace/ai-core
```

Then in Cursor: `Cmd+Shift+P` → **TypeScript: Restart TS Server** (and if needed **Developer: Reload Window**).

#### Prevention — run watch mode while developing

Keep `dist` continuously in sync by running the package in watch mode in its own terminal:

```bash
npm run dev -w @ai-workspace/ai-core   # tsc --watch, rebuilds dist on save
```

Recommended dev setup (separate terminals, all from repo root):

| Terminal | Command | Purpose |
|----------|---------|---------|
| 1 | `npm run dev -w @ai-workspace/ai-core` | rebuild `dist` on every change |
| 2 | `npm run dev -w @ai-workspace/api` | run API with reload |
| 3 | `npm run dev -w @ai-workspace/web` | run Next.js (later milestones) |

Do NOT use root `npm run dev` — npm runs workspaces sequentially, so `tsc --watch` blocks and the API never starts.

#### Important lesson

When editing a workspace package that other packages import, always keep its `dist` current (rebuild or watch). Otherwise the IDE reports false "unsafe / unresolved type" errors even though the code is correct.

---

## Upcoming milestones (not built yet)

| Milestone | Topic |
|-----------|-------|
| M3.4 | Next.js UI consuming SSE stream |
| M4 | Tokenization & context windows |
| M5 | Persistence (PostgreSQL + Prisma ORM) |
| M6 | Multi-turn chat capstone |
| V2 | Embeddings, vector DB, RAG |
| V3 | Tool calling, agents, MCP (Model Context Protocol) |

---

## Glossary

| Abbreviation | Full form |
|--------------|-----------|
| **ADR** | Architecture Decision Record |
| **API** | Application Programming Interface |
| **CoT** | Chain-of-thought (prompting technique) |
| **CJS** | CommonJS (Node.js module format) |
| **DI** | Dependency Injection |
| **DTO** | Data Transfer Object |
| **ESM** | ECMAScript Modules (`import`/`export`) |
| **HTTP** | Hypertext Transfer Protocol |
| **LLM** | Large Language Model |
| **LTS** | Long Term Support (stable Node.js release) |
| **MCP** | Model Context Protocol |
| **ORM** | Object-Relational Mapping |
| **RAG** | Retrieval-Augmented Generation |
| **SSE** | Server-Sent Events (one-way streaming) |
| **TS** | TypeScript |
| **TTFT** | Time To First Token (streaming latency metric) |

---

## Milestone checklist

- [x] Phase 0 — Monorepo scaffold
- [x] M1.1 — LLM concepts
- [x] M1.2 — First LLM API call (`POST /chat/complete`)
- [x] M1.3 — Error handling, retries, typed errors
- [x] M2.2 — Prompt builder
- [x] M3 — Streaming (`POST /chat/stream`)
- [ ] M3.4 — Frontend streaming UI
- [ ] M4 — Tokenization & context windows
- [ ] M5 — Database persistence
- [ ] M6 — Multi-turn chat

---

*Add new sections below this line as we progress.*
