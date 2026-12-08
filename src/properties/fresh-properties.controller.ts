import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { AskPropertiesDto } from './dto/ask-properties.dto';
import { SearchPropertiesDto } from './dto/search-properties.dto';
import { PropertiesService } from './properties.service';

@ApiTags('properties')
@Controller('properties')
export class FreshPropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get('fresh')
  @ApiBearerAuth()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary:
      'Just Listed: constructed_property listings, prioritize user city else recent',
  })
  @ApiQuery({
    name: 'city',
    required: false,
    description: 'Optional city override (defaults to signed-in user city)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Max listings to return (default 8, max 24)',
  })
  fresh(
    @Req() req: { user?: CurrentAccountPayload | null },
    @Query('city') city?: string,
    @Query('limit') limit?: string,
  ) {
    return this.propertiesService.listFreshConstructedProperties({
      city,
      account: req.user || null,
      limit: Number(limit) || 8,
    });
  }

  @Get('public/:id')
  @ApiOperation({
    summary:
      'Public property/plot detail by id from agency DB properties collection',
  })
  @ApiParam({ name: 'id', description: 'Listing MongoDB ObjectId' })
  getPublicById(@Param('id') id: string) {
    return this.propertiesService.getPublicById(id);
  }

  @Post('search')
  @ApiOperation({
    summary:
      'Home hero search: buy→sell / rent→rent; plot type uses kind=plot only',
  })
  search(@Body() dto: SearchPropertiesDto) {
    return this.propertiesService.searchListings(dto);
  }

  @Post('ask')
  @ApiOperation({
    summary:
      'Ask Makan: plain text → understood filters → matching listings in one call',
  })
  ask(@Body() dto: AskPropertiesDto) {
    return this.propertiesService.askListings(dto);
  }
}
