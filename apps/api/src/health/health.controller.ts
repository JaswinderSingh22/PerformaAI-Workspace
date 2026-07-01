import { Controller, Get } from '@nestjs/common';
import type { HealthStatus } from '@ai-workspace/shared';

@Controller('health')
export class HealthController {
  @Get()
  check(): HealthStatus {
    return { status: 'ok' };
  }
}
