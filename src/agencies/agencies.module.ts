import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTION } from '../common/account-type';
import { Property, PropertySchema } from '../properties/schemas/property.schema';
import {
  AgencyAccount,
  AgencyAccountSchema,
} from '../users/schemas/agency.schema';
import { AgenciesController } from './agencies.controller';
import { AgenciesService } from './agencies.service';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: AgencyAccount.name, schema: AgencyAccountSchema },
        { name: Property.name, schema: PropertySchema },
      ],
      DB_CONNECTION.agency,
    ),
  ],
  controllers: [AgenciesController],
  providers: [AgenciesService],
  exports: [AgenciesService],
})
export class AgenciesModule {}
