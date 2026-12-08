import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateReelStatusDto {
  @ApiProperty({
    example: true,
    description: 'true = enabled/active, false = disabled',
  })
  @IsBoolean()
  status!: boolean;
}
