import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export const SEARCH_PURPOSES = ['buy', 'rent'] as const;

export class SearchPropertiesDto {
  @ApiProperty({
    enum: SEARCH_PURPOSES,
    example: 'buy',
    description: 'buy maps to agency purpose=sell; rent maps to purpose=rent',
  })
  @IsIn(SEARCH_PURPOSES)
  purpose!: (typeof SEARCH_PURPOSES)[number];

  @ApiProperty({ example: 'Karachi' })
  @IsString()
  @MaxLength(80)
  city!: string;

  @ApiProperty({
    example: 'DHA Phase 6',
    description: 'Area / location text (can be typed manually)',
  })
  @IsString()
  @MaxLength(160)
  area!: string;

  @ApiProperty({
    example: 'plot',
    description: 'UI property type. Use plot to search kind=plot only.',
  })
  @IsString()
  @MaxLength(80)
  propertyType!: string;

  @ApiProperty({ example: 50000000, description: 'Max budget / rent' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  budget!: number;

  @ApiPropertyOptional({
    example: 3,
    description: 'Optional min bedrooms (ignored for plots)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  beds?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'Optional min bathrooms (ignored for plots)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  baths?: number;

  @ApiPropertyOptional({ example: 48 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;
}
