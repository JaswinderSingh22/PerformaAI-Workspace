export { createLLMClient } from './llm/client.js';
export type { LLMClientConfig } from './llm/client.js';
export { LLMError, LLMRateLimitError } from './llm/errors.js';
export type { LLMErrorCode } from './llm/errors.js';
export type {
  Message,
  Role,
  CompletionRequest,
  CompletionResponse,
  StreamChunk,
} from './llm/types.js';
export { buildWorkspacePrompt } from './prompts/builder.js';
export { WORKSPACE_SYSTEM_PROMPT_V1 } from './prompts/templates.js';
export type { WorkspacePromptInput } from './prompts/builder.js';
