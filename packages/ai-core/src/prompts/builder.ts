import type { Message } from '../llm/types.js';
import { WORKSPACE_SYSTEM_PROMPT_V1 } from './templates.js';

export type WorkspacePromptInput = {
  userMessage: string;
  systemPrompt?: string;
};

export function buildWorkspacePrompt(input: WorkspacePromptInput): Message[] {
  return [
    {
      role: 'system',
      content: input.systemPrompt ?? WORKSPACE_SYSTEM_PROMPT_V1,
    },
    {
      role: 'user',
      content: input.userMessage,
    },
  ];
}
