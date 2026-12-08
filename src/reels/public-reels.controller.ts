import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ReelsService } from './reels.service';

@ApiTags('reels')
@Controller('reels')
export class PublicReelsController {
  constructor(private readonly reelsService: ReelsService) {}

  @Get('feed')
  @ApiOperation({
    summary: 'Public Makaan Reels feed — active reels only, newest first',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Max reels (default 40, max 80)',
  })
  feed(@Query('limit') limit?: string) {
    return this.reelsService.listFeed(Number(limit) || 40);
  }
}
