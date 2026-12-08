import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTION } from '../common/account-type';
import {
  LawyerAccount,
  LawyerAccountSchema,
} from '../users/schemas/lawyer.schema';
import { LawyersController } from './lawyers.controller';
import { LawyersService } from './lawyers.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: LawyerAccount.name, schema: LawyerAccountSchema }],
      DB_CONNECTION.lawyer,
    ),
  ],
  controllers: [LawyersController],
  providers: [LawyersService],
  exports: [LawyersService],
})
export class LawyersModule {}
