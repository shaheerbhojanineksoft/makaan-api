import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { CurrentAccount } from '../auth/current-account.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { CreateContactRequestDto } from './dto/create-contact-request.dto';
import { ContactService } from './contact.service';

@ApiTags('contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Get('cooldown')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get user contact cooldown / last ticket raise time' })
  getCooldown(@CurrentAccount() account: CurrentAccountPayload) {
    return this.contactService.getCooldown(account);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Submit contact / support request from a user' })
  create(
    @Body() dto: CreateContactRequestDto,
    @Req() req: { user?: CurrentAccountPayload | null },
  ) {
    return this.contactService.create(dto, req.user || null);
  }
}
