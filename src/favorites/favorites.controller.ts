import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  CurrentAccount,
  type CurrentAccountPayload,
} from '../auth/current-account.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ToggleFavoriteDto } from './dto/toggle-favorite.dto';
import { FavoritesService } from './favorites.service';

function requireUserAccount(account: CurrentAccountPayload) {
  if (!account?.accountId || account.type !== 'user') {
    throw new ForbiddenException(
      'Please sign in as a user to manage favourites',
    );
  }
  return account;
}

@ApiTags('favorites')
@ApiBearerAuth()
@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post()
  @ApiOperation({ summary: 'Add a listing or agency to favourites' })
  add(
    @CurrentAccount() account: CurrentAccountPayload,
    @Body() dto: ToggleFavoriteDto,
  ) {
    const user = requireUserAccount(account);
    return this.favoritesService.add(user.accountId, user.type, dto);
  }

  @Post('remove')
  @ApiOperation({ summary: 'Remove a listing or agency from favourites' })
  remove(
    @CurrentAccount() account: CurrentAccountPayload,
    @Body() dto: ToggleFavoriteDto,
  ) {
    const user = requireUserAccount(account);
    return this.favoritesService.remove(user.accountId, user.type, dto);
  }

  @Get()
  @ApiOperation({
    summary:
      'Get favourites by type: ids | listings | agencies | all (default ids)',
  })
  @ApiQuery({
    name: 'type',
    required: false,
    description: 'ids | listings | agencies | all',
    example: 'listings',
  })
  list(
    @CurrentAccount() account: CurrentAccountPayload,
    @Query('type') type?: string,
  ) {
    const user = requireUserAccount(account);
    return this.favoritesService.list(
      user.accountId,
      user.type,
      type || 'ids',
    );
  }
}
