import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service';

@ApiTags('agencies')
@Controller('agencies')
export class AgenciesController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Get('featured')
  @ApiOperation({
    summary: 'List featured agencies (isFeatured=true) for the home experts section',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Max agencies to return (default 8, max 48)',
  })
  listFeatured(@Query('limit') limit?: string) {
    return this.agenciesService.listFeatured(Number(limit) || 8);
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Get agency detail by id from agency DB users collection (public profile)',
  })
  @ApiParam({ name: 'id', description: 'Agency MongoDB ObjectId' })
  getById(@Param('id') id: string) {
    return this.agenciesService.getById(id);
  }
}
