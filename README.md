# AI Workspace

Learning-first AI chat workspace monorepo.

## Structure

- `apps/web` — Next.js frontend
- `apps/api` — NestJS backend
- `packages/ai-core` — LLM (Large Language Model) logic, framework-free
- `packages/shared` — Shared TypeScript types

## Setup

```bash
npm install
npm run build -w @ai-workspace/shared
npm run build -w @ai-workspace/ai-core
```

## Dev

```bash
npm run dev -w @ai-workspace/api   # http://localhost:3001
npm run dev -w @ai-workspace/web   # http://localhost:3000
```

Health check: `GET http://localhost:3001/health`
