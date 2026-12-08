import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  REEL_CITIES,
  REEL_MAX_SECONDS,
  REEL_MIN_SECONDS,
  REEL_PROJECT_TYPES,
  REEL_PURPOSES,
} from '../schemas/reel.schema';

export class CreateReelDto {
  @ApiProperty({ example: 'DHA Phase 6 Villa Walkthrough' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ enum: REEL_CITIES, example: 'Karachi' })
  @IsIn([...REEL_CITIES])
  city!: string;

  @ApiProperty({ example: 'DHA Phase 6' })
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  area!: string;

  @ApiProperty({ enum: REEL_PROJECT_TYPES, example: 'Villas' })
  @IsIn([...REEL_PROJECT_TYPES])
  projectType!: string;

  @ApiProperty({ enum: REEL_PURPOSES, example: 'Sale' })
  @IsIn([...REEL_PURPOSES])
  purpose!: (typeof REEL_PURPOSES)[number];

  @ApiProperty({
    example: '4 bed luxury villa with lawn — soft launch inventory.',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(100)
  caption!: string;

  @ApiProperty({
    example: 'data:video/mp4;base64,...',
    description: 'Reel video (data-URL or URL). Keep under ~12MB for MongoDB.',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(12_000_000)
  video!: string;

  @ApiPropertyOptional({
    example: 'data:image/jpeg;base64,/9j/4AAQ...',
    description: 'Listing thumbnail / cover frame (data-URL or URL)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5_000_000)
  thumbnail?: string;

  @ApiProperty({ example: 28, description: 'Duration in seconds (10–60)' })
  @Type(() => Number)
  @IsNumber()
  @Min(REEL_MIN_SECONDS)
  @Max(REEL_MAX_SECONDS)
  durationSec!: number;
}
