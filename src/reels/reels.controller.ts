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
import { CreateReelDto } from './dto/create-reel.dto';
import { UpdateReelStatusDto } from './dto/update-reel-status.dto';
import { ReelsService } from './reels.service';

@ApiTags('reels')
@ApiBearerAuth()
@Controller('reels')
@UseGuards(JwtAuthGuard)
export class ReelsController {
  constructor(private readonly reelsService: ReelsService) {}

  @Post()
  @ApiOperation({ summary: 'Create agency property reel' })
  create(
    @CurrentAccount() account: CurrentAccountPayload,
    @Body() dto: CreateReelDto,
  ) {
    return this.reelsService.create(account.accountId, account.type, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my agency reels' })
  listMine(@CurrentAccount() account: CurrentAccountPayload) {
    return this.reelsService.listMine(account.accountId, account.type);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Enable or disable a reel' })
  updateStatus(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
    @Body() dto: UpdateReelStatusDto,
  ) {
    return this.reelsService.updateStatus(
      account.accountId,
      account.type,
      id,
      dto.status,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete one of my agency reels' })
  remove(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
  ) {
    return this.reelsService.remove(account.accountId, account.type, id);
  }
}
