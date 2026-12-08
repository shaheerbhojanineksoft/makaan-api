import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentAccount } from '../auth/current-account.decorator';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AccountsService } from '../users/accounts.service';
import { SubscribeAlertsDto } from './dto/subscribe-alerts.dto';

@ApiTags('alerts')
@ApiBearerAuth()
@Controller('alerts')
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post('subscribe')
  @ApiOperation({
    summary: 'Subscribe the signed-in user to property alerts (sets isAlert=true)',
  })
  subscribe(
    @CurrentAccount() account: CurrentAccountPayload,
    @Body() dto: SubscribeAlertsDto,
  ) {
    return this.accountsService.subscribeAlerts(
      account.accountId,
      account.type,
      dto.email,
    );
  }
}
