import { Body, Controller, Post, UseGuards } from '@nestjs/common';

import { AiService } from './ai.service.js';
import { AnalyzeTaskDto } from './dto/analyze-task.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('analyze')
  async analyzeTask(@Body() dto: AnalyzeTaskDto) {
    const result = await this.aiService.analyzeTask(dto.title, dto.description);

    return {
      message: 'Task successfully analyzed by AI',
      data: result,
    };
  }
}
