import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTION } from '../common/account-type';
import {
  AgencyAccount,
  AgencyAccountSchema,
} from '../users/schemas/agency.schema';
import { PublicRecommendationsController } from './public-recommendations.controller';
import { RecommendationsController } from './recommendations.controller';
import { RecommendationsService } from './recommendations.service';
import {
  Recommendation,
  RecommendationSchema,
} from './schemas/recommendation.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: Recommendation.name, schema: RecommendationSchema },
        { name: AgencyAccount.name, schema: AgencyAccountSchema },
      ],
      DB_CONNECTION.agency,
    ),
  ],
  controllers: [PublicRecommendationsController, RecommendationsController],
  providers: [RecommendationsService],
  exports: [RecommendationsService],
})
export class RecommendationsModule {}
