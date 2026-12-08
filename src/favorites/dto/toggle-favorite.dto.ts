import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import { FAVORITE_KINDS } from '../schemas/favorite.schema';

export class ToggleFavoriteDto {
  @ApiProperty({
    enum: FAVORITE_KINDS,
    example: 'property',
    description: 'property | plot | project | agent',
  })
  @IsIn([...FAVORITE_KINDS])
  kind!: (typeof FAVORITE_KINDS)[number];

  @ApiProperty({
    example: '674a1b2c3d4e5f6789012345',
    description: 'Favourite target id (listing or agency)',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  id!: string;
}
