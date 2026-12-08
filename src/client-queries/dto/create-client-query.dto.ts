import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ClientQueryAgencyInfoDto {
  @ApiProperty({ example: '674a1b2c3d4e5f6789012345' })
  @IsMongoId()
  id!: string;

  @ApiProperty({ example: 'Raza Estates & Builders' })
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @ApiProperty({ example: 'Ahmed Raza' })
  @IsString()
  @MaxLength(120)
  ownerName!: string;
}

export class ClientQueryPropertyInfoDto {
  @ApiProperty({ example: '674a1b2c3d4e5f6789012345' })
  @IsMongoId()
  id!: string;

  @ApiProperty({ example: 'Sea-Facing 3 Bed Luxury Apartment' })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @ApiProperty({ example: 'sell', description: 'sell | rent (or sale)' })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  purpose!: string;
}

export class CreateClientQueryDto {
  @ApiProperty({ example: 'Ahmed Raza' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ example: '+92 300 0000000' })
  @IsString()
  @MinLength(7)
  @MaxLength(40)
  @Matches(/^\+?[0-9][0-9\s\-()]*[0-9]$/, {
    message: 'phoneNumber must be a valid number',
  })
  phoneNumber!: string;

  @ApiPropertyOptional({ example: 'you@example.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  emailAddress?: string;

  @ApiPropertyOptional({
    example: 'I am interested in this property. Please share availability.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;

  @ApiPropertyOptional({
    example: 'Morning (9 AM - 12 PM)',
    description: 'Preferred callback window',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  bestTimeToCall?: string;

  @ApiProperty({
    example: true,
    description: 'Must be true — user accepted terms and conditions',
  })
  @IsBoolean()
  @Equals(true, { message: 'termsAndCondition must be accepted' })
  termsAndCondition!: boolean;

  @ApiProperty({ type: ClientQueryAgencyInfoDto })
  @ValidateNested()
  @Type(() => ClientQueryAgencyInfoDto)
  agencyInfo!: ClientQueryAgencyInfoDto;

  @ApiProperty({ type: ClientQueryPropertyInfoDto })
  @ValidateNested()
  @Type(() => ClientQueryPropertyInfoDto)
  propertyInfo!: ClientQueryPropertyInfoDto;
}
