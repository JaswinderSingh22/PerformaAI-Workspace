import { Injectable } from '@nestjs/common';
import { createLLMClient } from '@ai-workspace/ai-core';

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
      messages: [
        {
          role: 'system',
          content: 'You are a helpful assistant in an AI workspace.',
        },
        { role: 'user', content: userMessage },
      ],
    });
  }
}
