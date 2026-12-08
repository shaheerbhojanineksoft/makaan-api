import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export const CONTACT_REASONS = [
  'Buying',
  'Renting',
  'Selling',
  'General Inquiry',
] as const;

export class CreateContactRequestDto {
  @ApiProperty({ example: 'Ahmed Raza' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({ example: 'you@example.com' })
  @IsEmail()
  @MaxLength(160)
  email!: string;

  @ApiProperty({ example: '+92 300 0000000' })
  @IsString()
  @MinLength(7)
  @MaxLength(40)
  @Matches(/^\+?[0-9][0-9\s\-()]*[0-9]$/, {
    message: 'phone must be a valid number',
  })
  phone!: string;

  @ApiProperty({ example: 'Buying', enum: CONTACT_REASONS })
  @IsString()
  @IsIn([...CONTACT_REASONS])
  reason!: string;

  @ApiProperty({
    example:
      'I am looking for a 10 marla house in DHA Karachi within a mid-range budget.',
  })
  @IsString()
  @MinLength(20)
  @MaxLength(600)
  message!: string;
}
