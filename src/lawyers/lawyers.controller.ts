import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { LawyersService } from './lawyers.service';

@ApiTags('lawyers')
@Controller('lawyers')
export class LawyersController {
  constructor(private readonly lawyersService: LawyersService) {}

  @Get()
  @ApiOperation({
    summary: 'List all lawyers from makaan_lawyer for the trusted-lawyers screen',
  })
  listAll() {
    return this.lawyersService.listAll();
  }
}
