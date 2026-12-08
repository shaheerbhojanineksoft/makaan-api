import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { DB_CONNECTION } from '../common/account-type';
import {
  UserAccount,
  UserAccountSchema,
} from '../users/schemas/user.schema';
import { FreshPropertiesController } from './fresh-properties.controller';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';
import { Property, PropertySchema } from './schemas/property.schema';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature(
      [{ name: Property.name, schema: PropertySchema }],
      DB_CONNECTION.agency,
    ),
    MongooseModule.forFeature(
      [{ name: UserAccount.name, schema: UserAccountSchema }],
      DB_CONNECTION.user,
    ),
  ],
  controllers: [FreshPropertiesController, PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}



