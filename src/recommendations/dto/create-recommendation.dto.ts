import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  RECOMMENDATION_CATEGORIES,
  RECOMMENDATION_CITIES,
  RECOMMENDATION_STATUSES,
} from '../schemas/recommendation.schema';

class RecommendationContentDto {
  @ApiProperty({ example: 'Why we recommend it' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  heading!: string;

  @ApiProperty({
    example: 'Strong enquiry and cleaner paperwork in this pocket.',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  value!: string;
}

export class CreateRecommendationDto {
  @ApiProperty({
    example: 'data:image/jpeg;base64,/9j/4AAQ...',
    description: 'Single recommendation image (data-URL or URL)',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(5_000_000)
  image!: string;

  @ApiProperty({ example: 'Clifton high-rise bookings this quarter' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ example: 'Sea View Residences' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  projectName?: string;

  @ApiProperty({
    enum: RECOMMENDATION_CATEGORIES,
    example: 'Market Insights',
  })
  @IsIn([...RECOMMENDATION_CATEGORIES])
  category!: string;

  @ApiProperty({ example: 'Block 4, Clifton' })
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  location!: string;

  @ApiProperty({ enum: RECOMMENDATION_CITIES, example: 'Karachi' })
  @IsIn([...RECOMMENDATION_CITIES])
  city!: string;

  @ApiProperty({ type: [RecommendationContentDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => RecommendationContentDto)
  content!: RecommendationContentDto[];

  @ApiProperty({
    enum: RECOMMENDATION_STATUSES,
    example: 'draft',
  })
  @IsIn([...RECOMMENDATION_STATUSES])
  status!: (typeof RECOMMENDATION_STATUSES)[number];
}
