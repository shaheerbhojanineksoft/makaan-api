import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { CurrentAccount } from '../auth/current-account.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { CreateClientQueryDto } from './dto/create-client-query.dto';
import { ClientQueriesService } from './client-queries.service';

@ApiTags('client-queries')
@Controller('client-queries')
export class ClientQueriesController {
  constructor(private readonly clientQueriesService: ClientQueriesService) {}

  @Get('status/:propertyId')
  @ApiBearerAuth()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary:
      'Check if the signed-in user already submitted a query for this listing',
  })
  @ApiParam({ name: 'propertyId', description: 'Listing MongoDB ObjectId' })
  status(
    @Param('propertyId') propertyId: string,
    @Req() req: { user?: CurrentAccountPayload | null },
  ) {
    return this.clientQueriesService.getStatusForListing(
      propertyId,
      req.user || null,
    );
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({
    summary:
      'Submit listing query (message, bestTimeToCall, agencyInfo + propertyInfo) → agency DB client_queries. Auth optional but preferred for userId.',
  })
  create(
    @Body() dto: CreateClientQueryDto,
    @Req() req: { user?: CurrentAccountPayload | null },
  ) {
    return this.clientQueriesService.create(dto, req.user || null);
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: 'List client queries for the signed-in agency (agencyId from token)',
  })
  listMine(@CurrentAccount() account: CurrentAccountPayload) {
    return this.clientQueriesService.listForAgency(
      account.accountId,
      account.type,
    );
  }
}
