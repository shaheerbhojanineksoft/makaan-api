import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  PROPERTY_CITIES,
  PROPERTY_KINDS,
  PROPERTY_PURPOSES,
  PROPERTY_TYPE_VALUES,
  SIZE_AREA_VALUES,
} from '../schemas/property.schema';

class PropertySizeDto {
  @ApiProperty({ enum: SIZE_AREA_VALUES, example: 'marla' })
  @IsIn([...SIZE_AREA_VALUES])
  area!: string;

  @ApiProperty({ example: 10 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  unit!: number;
}

export class CreatePropertyDto {
  @ApiProperty({
    enum: PROPERTY_KINDS,
    example: 'constructed_property',
  })
  @IsIn([...PROPERTY_KINDS])
  kind!: (typeof PROPERTY_KINDS)[number];

  @ApiProperty({ example: 'Corner bungalow in DHA Phase 6' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ example: 'DHA Phase 6 Residencia' })
  @ValidateIf((dto: CreatePropertyDto) => dto.kind === 'constructed_property')
  @IsOptional()
  @IsString()
  @MaxLength(200)
  projectName?: string;

  @ApiProperty({ example: 'Street 12, DHA Phase 6' })
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  location!: string;

  @ApiProperty({ enum: PROPERTY_CITIES, example: 'Karachi' })
  @IsIn([...PROPERTY_CITIES])
  city!: string;

  @ApiProperty({
    enum: PROPERTY_TYPE_VALUES,
    example: 'bungalow',
  })
  @IsIn([...PROPERTY_TYPE_VALUES])
  propertyType!: string;

  @ApiProperty({ enum: PROPERTY_PURPOSES, example: 'sell' })
  @IsIn([...PROPERTY_PURPOSES])
  purpose!: (typeof PROPERTY_PURPOSES)[number];

  @ApiProperty({ example: 45000000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @ApiProperty({ type: PropertySizeDto })
  @ValidateNested()
  @Type(() => PropertySizeDto)
  size!: PropertySizeDto;

  @ApiProperty({
    type: [String],
    description: 'Image data-URLs or URLs (1–10)',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(5_000_000, { each: true })
  images!: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(120, { each: true })
  highlights?: string[];

  @ApiProperty({
    example:
      'Spacious corner bungalow with modern finishes and covered car porch in a prime DHA location.',
  })
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  about!: string;

  @ApiPropertyOptional({ example: 4 })
  @ValidateIf((dto: CreatePropertyDto) => dto.kind === 'constructed_property')
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  bedrooms?: number;

  @ApiPropertyOptional({ example: 3 })
  @ValidateIf(
    (dto: CreatePropertyDto) =>
      dto.kind === 'constructed_property' &&
      dto.bathrooms !== undefined &&
      dto.bathrooms !== null,
  )
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  bathrooms?: number | null;

  @ApiPropertyOptional({ example: 2 })
  @ValidateIf(
    (dto: CreatePropertyDto) =>
      dto.kind === 'constructed_property' &&
      dto.parking !== undefined &&
      dto.parking !== null,
  )
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  parking?: number | null;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf((dto: CreatePropertyDto) => dto.kind === 'constructed_property')
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  amenities?: string[];

  @ApiPropertyOptional({ example: 'A-214' })
  @ValidateIf((dto: CreatePropertyDto) => dto.kind === 'plot')
  @IsOptional()
  @IsString()
  @MaxLength(80)
  plotNo?: string;

  @ApiPropertyOptional({ example: '30 x 60' })
  @ValidateIf((dto: CreatePropertyDto) => dto.kind === 'plot')
  @IsOptional()
  @IsString()
  @MaxLength(80)
  dimensions?: string;

  @ApiPropertyOptional({ example: 'Open' })
  @ValidateIf((dto: CreatePropertyDto) => dto.kind === 'plot')
  @IsOptional()
  @IsString()
  @MaxLength(80)
  ownership?: string;

  @ApiPropertyOptional({ example: true })
  @ValidateIf((dto: CreatePropertyDto) => dto.kind === 'plot')
  @IsOptional()
  @IsBoolean()
  possession?: boolean;
}
