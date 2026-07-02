import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ChatService } from './chat.service';
import { CompleteChatDto } from './dto/complete-chat.dto';
import { mapLLMErrorToHttp } from './chat.exceptions';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('complete')
  async complete(@Body() body: CompleteChatDto) {
    const message = body.message?.trim();

    if (!message) {
      throw new BadRequestException('message is required');
    }

    try {
      return await this.chatService.complete(message);
    } catch (error) {
      throw mapLLMErrorToHttp(error);
    }
  }

  @Post('stream')
  async stream(@Body() body: CompleteChatDto, @Res() res: Response) {
    const message = body.message?.trim();

    if (!message) {
      throw new BadRequestException('message is required');
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      for await (const chunk of this.chatService.stream(message)) {
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);

        if (chunk.done) {
          break;
        }
      }
    } catch (error) {
      const httpError = mapLLMErrorToHttp(error);
      res.write(
        `data: ${JSON.stringify({ error: httpError.message, done: true })}\n\n`,
      );
    } finally {
      res.end();
    }
  }
}
