import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTION } from '../common/account-type';
import {
  AgencyAccount,
  AgencyAccountSchema,
} from '../users/schemas/agency.schema';
import { PublicReelsController } from './public-reels.controller';
import { ReelsController } from './reels.controller';
import { ReelsService } from './reels.service';
import { Reel, ReelSchema } from './schemas/reel.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Reel.name, schema: ReelSchema },
        { name: AgencyAccount.name, schema: AgencyAccountSchema },
      ],
      DB_CONNECTION.agency,
    ),
  ],
  controllers: [PublicReelsController, ReelsController],
  providers: [ReelsService],
  exports: [ReelsService],
})
export class ReelsModule {}
