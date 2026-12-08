import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentAccount } from '../auth/current-account.decorator';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateRecommendationDto } from './dto/create-recommendation.dto';
import { RecommendationsService } from './recommendations.service';

@ApiTags('recommendations')
@ApiBearerAuth()
@Controller('recommendations')
@UseGuards(JwtAuthGuard)
export class RecommendationsController {
  constructor(
    private readonly recommendationsService: RecommendationsService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create agency recommendation (draft or published)' })
  create(
    @CurrentAccount() account: CurrentAccountPayload,
    @Body() dto: CreateRecommendationDto,
  ) {
    return this.recommendationsService.create(
      account.accountId,
      account.type,
      dto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List my agency recommendations' })
  listMine(@CurrentAccount() account: CurrentAccountPayload) {
    return this.recommendationsService.listMine(
      account.accountId,
      account.type,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one of my agency recommendations' })
  getMine(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
  ) {
    return this.recommendationsService.getMine(
      account.accountId,
      account.type,
      id,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a draft recommendation' })
  update(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
    @Body() dto: CreateRecommendationDto,
  ) {
    return this.recommendationsService.update(
      account.accountId,
      account.type,
      id,
      dto,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete one of my agency recommendations' })
  remove(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
  ) {
    return this.recommendationsService.remove(
      account.accountId,
      account.type,
      id,
    );
  }
}
