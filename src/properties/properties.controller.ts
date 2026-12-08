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
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertiesService } from './properties.service';

@ApiTags('properties')
@ApiBearerAuth()
@Controller('properties')
@UseGuards(JwtAuthGuard)
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Post()
  @ApiOperation({ summary: 'Create constructed property or plot listing' })
  create(
    @CurrentAccount() account: CurrentAccountPayload,
    @Body() dto: CreatePropertyDto,
  ) {
    return this.propertiesService.create(account.accountId, account.type, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my agency properties' })
  listMine(@CurrentAccount() account: CurrentAccountPayload) {
    return this.propertiesService.listMine(account.accountId, account.type);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one of my agency properties' })
  getMine(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
  ) {
    return this.propertiesService.getMine(account.accountId, account.type, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update one of my agency properties' })
  update(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
    @Body() dto: CreatePropertyDto,
  ) {
    return this.propertiesService.update(
      account.accountId,
      account.type,
      id,
      dto,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete one of my agency properties' })
  remove(
    @CurrentAccount() account: CurrentAccountPayload,
    @Param('id') id: string,
  ) {
    return this.propertiesService.remove(account.accountId, account.type, id);
  }
}
