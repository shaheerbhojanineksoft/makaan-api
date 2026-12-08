import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { DEAL_TYPES } from '../schemas/deal.schema';

class DealBrokerDto {
  @ApiProperty({ example: 'Imran Broker' })
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 80000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  commission!: number;
}

class DealExpenseDto {
  @ApiProperty({ example: 'Society transfer fee' })
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  key!: string;

  @ApiProperty({ example: 25000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  value!: number;
}

export class CreateDealDto {
  @ApiProperty({ enum: DEAL_TYPES, example: 'buy' })
  @IsIn([...DEAL_TYPES])
  dealType!: (typeof DEAL_TYPES)[number];

  @ApiProperty({ example: '2026-11-02' })
  @IsDateString()
  dealDate!: string;

  @ApiProperty({ example: 'Ali Hassan' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  client1Name!: string;

  @ApiPropertyOptional({ example: 'Sara Khan' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  client2Name?: string;

  @ApiProperty({ example: 'Plot no 3, Street 2, DHA Phase 6' })
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  dealOn!: string;

  @ApiProperty({ example: 450000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  brokerageAmount!: number;

  @ApiProperty({ example: 85000000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  dealAmount!: number;

  @ApiPropertyOptional({ type: [DealBrokerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => DealBrokerDto)
  brokers?: DealBrokerDto[];

  @ApiPropertyOptional({ type: [DealExpenseDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => DealExpenseDto)
  expenses?: DealExpenseDto[];
}
