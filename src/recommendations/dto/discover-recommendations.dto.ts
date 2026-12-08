import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class DiscoverRecommendationsDto {
  @ApiPropertyOptional({
    description: 'Category tab. Omit or empty = All Recommendations',
    example: 'Upcoming Projects',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  category?: string;

  @ApiPropertyOptional({ example: 'Karachi' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @ApiPropertyOptional({
    description: 'Area / location filter (partial match)',
    example: 'Clifton',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @ApiPropertyOptional({
    description: 'Search title, project, city, area, content',
    example: 'DHA',
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  q?: string;
}
