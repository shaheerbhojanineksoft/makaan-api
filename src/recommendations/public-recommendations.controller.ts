import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DiscoverRecommendationsDto } from './dto/discover-recommendations.dto';
import { RecommendationsService } from './recommendations.service';

@ApiTags('recommendations')
@Controller('recommendations')
export class PublicRecommendationsController {
  constructor(
    private readonly recommendationsService: RecommendationsService,
  ) {}

  @Get('discover')
  @ApiOperation({
    summary:
      'Public What Our Agents Recommend feed — published only; default = all',
  })
  discover(@Query() query: DiscoverRecommendationsDto) {
    return this.recommendationsService.listPublished(query);
  }

  @Get('discover/:id')
  @ApiOperation({ summary: 'Public recommendation detail (published only)' })
  discoverOne(@Param('id') id: string) {
    return this.recommendationsService.getPublished(id);
  }
}
