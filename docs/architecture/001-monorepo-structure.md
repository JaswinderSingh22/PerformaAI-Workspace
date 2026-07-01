# ADR 001: Monorepo Structure

**ADR** = Architecture Decision Record — a short doc explaining why we made a structural choice.

**Status:** Accepted  
**Date:** 2026-07-01

## Context

We are building an AI Workspace as a learning-first, production-oriented project.
The codebase needs a frontend, backend, shared types, and a dedicated AI logic layer.

## Decision

Use an npm workspaces monorepo with this layout:

```
apps/web          → Next.js frontend (UI only)
apps/api          → NestJS backend (HTTP + database orchestration)
packages/ai-core  → LLM logic (framework-free TypeScript)
packages/shared   → Shared types used by web and api
```

## Rules

1. **AI logic lives only in `packages/ai-core`**
   - No LLM calls in React components
   - No LLM calls in NestJS controllers
   - Controllers call services; services call `ai-core`

2. **API is a thin orchestration layer**
   - Handles HTTP (Hypertext Transfer Protocol), validation, persistence
   - Does not contain prompt engineering or token counting logic

3. **Shared types live in `packages/shared`**
   - Contracts between frontend and backend (e.g. `HealthStatus`)
   - Avoid duplicating types in web and api

4. **Ports**
   - Web: `3000`
   - API: `3001`

## Why a monorepo?

- One place for frontend, backend, and AI logic
- Shared TypeScript types without publishing packages
- Easier refactors as the AI pipeline grows

## Alternatives considered

| Approach | Why not (for now) |
|----------|-------------------|
| Separate repos | Harder to share types; overkill for solo learning |
| LLM logic inside NestJS services | Couples AI to HTTP framework; harder to test and reuse |
| LangChain from day one | Hides fundamentals we want to learn first |

## Consequences

- Must build shared packages before API can import them
- `npm install` must run from the repo root
- Clear boundaries make it easier to add RAG, agents, and MCP later