import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { PropertiesService } from '../properties/properties.service';

@ApiTags('plots')
@Controller('plots')
export class PlotsController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get('discover')
  @ApiBearerAuth()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary:
      'Discover plots for home: prioritize logged-in user city, else recent plots',
  })
  @ApiQuery({
    name: 'city',
    required: false,
    description: 'Optional city override (defaults to signed-in user city)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Max plots to return (default 8, max 24)',
  })
  discover(
    @Req() req: { user?: CurrentAccountPayload | null },
    @Query('city') city?: string,
    @Query('limit') limit?: string,
  ) {
    return this.propertiesService.listDiscoverPlots({
      city,
      account: req.user || null,
      limit: Number(limit) || 8,
    });
  }
}
