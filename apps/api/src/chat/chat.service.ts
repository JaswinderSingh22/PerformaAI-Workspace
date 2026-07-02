import { Injectable } from '@nestjs/common';
import { createLLMClient, buildWorkspacePrompt } from '@ai-workspace/ai-core';

@Injectable()
export class ChatService {
  private readonly llm = createLLMClient({
    apiKey: process.env.OPENAI_API_KEY ?? '',
    defaultModel: 'gpt-4o-mini',
  });

  async complete(userMessage: string) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set');
    }

    return this.llm.complete({
      messages: buildWorkspacePrompt({
        userMessage,
      }),
    });
  }

  stream(userMessage: string) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set');
    }

    return this.llm.streamComplete({
      messages: buildWorkspacePrompt({ userMessage }),
    });
  }
}
