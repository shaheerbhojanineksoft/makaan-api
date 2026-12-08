import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class AskPropertiesDto {
  @ApiProperty({
    example: 'ghar acha ho hyderabad mai ho',
    description: 'Plain-language Ask Makan query (Roman Urdu or English)',
  })
  @IsString()
  @MinLength(4)
  @MaxLength(280)
  query!: string;
}
