import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { CreateDealDto } from './dto/create-deal.dto';
import { DealsService } from './deals.service';

@ApiTags('deals')
@ApiBearerAuth()
@Controller('deals')
@UseGuards(JwtAuthGuard)
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a closed deal for my agency' })
  create(
    @CurrentAccount() account: CurrentAccountPayload,
    @Body() dto: CreateDealDto,
  ) {
    return this.dealsService.create(account.accountId, account.type, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my agency deals with summary totals' })
  listMine(@CurrentAccount() account: CurrentAccountPayload) {
    return this.dealsService.listMine(account.accountId, account.type);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete one of my agency deals' })
  remove(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
  ) {
    return this.dealsService.remove(account.accountId, account.type, id);
  }
}
