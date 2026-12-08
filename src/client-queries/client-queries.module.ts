import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DB_CONNECTION } from '../common/account-type';
import { ClientQueriesController } from './client-queries.controller';
import { ClientQueriesService } from './client-queries.service';
import {
  ClientQuery,
  ClientQuerySchema,
} from './schemas/client-query.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [{ name: ClientQuery.name, schema: ClientQuerySchema }],
      DB_CONNECTION.agency,
    ),
  ],
  controllers: [ClientQueriesController],
  providers: [ClientQueriesService],
  exports: [ClientQueriesService],
})
export class ClientQueriesModule {}
