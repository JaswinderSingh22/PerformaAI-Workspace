import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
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
}
