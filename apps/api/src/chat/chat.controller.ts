import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CompleteChatDto } from './dto/complete-chat.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('complete')
  complete(@Body() body: CompleteChatDto) {
    const message = body.message?.trim();

    if (!message) {
      throw new BadRequestException('message is required');
    }

    return this.chatService.complete(message);
  }
}
