import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentAccount } from '../auth/current-account.decorator';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('counts')
  @ApiOperation({
    summary:
      'Agency dashboard counts (active listings, recommendations, reels, client queries, deals)',
  })
  getCounts(@CurrentAccount() account: CurrentAccountPayload) {
    return this.dashboardService.getCounts(account.accountId, account.type);
  }
}
