import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminModule } from './admin/admin.module';
import { AgenciesModule } from './agencies/agencies.module';
import { AlertsModule } from './alerts/alerts.module';
import { AuthModule } from './auth/auth.module';
import { DB_CONNECTION } from './common/account-type';
import { ClientQueriesModule } from './client-queries/client-queries.module';
import { ContactModule } from './contact/contact.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DealsModule } from './deals/deals.module';
import { FavoritesModule } from './favorites/favorites.module';
import { LawyersModule } from './lawyers/lawyers.module';
import { PlotsModule } from './plots/plots.module';
import { ProfileModule } from './profile/profile.module';
import { PropertiesModule } from './properties/properties.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { ReelsModule } from './reels/reels.module';
import { SupportModule } from './support/support.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    MongooseModule.forRootAsync({
      connectionName: DB_CONNECTION.user,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: `${configService.get<string>('MONGODB_HOST') || 'mongodb://127.0.0.1:27017'}/makaan_user`,
      }),
    }),
    MongooseModule.forRootAsync({
      connectionName: DB_CONNECTION.agency,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: `${configService.get<string>('MONGODB_HOST') || 'mongodb://127.0.0.1:27017'}/makaan_agency`,
      }),
    }),
    MongooseModule.forRootAsync({
      connectionName: DB_CONNECTION.lawyer,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: `${configService.get<string>('MONGODB_HOST') || 'mongodb://127.0.0.1:27017'}/makaan_lawyer`,
      }),
    }),
    MongooseModule.forRootAsync({
      connectionName: DB_CONNECTION.admin,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: `${configService.get<string>('MONGODB_HOST') || 'mongodb://127.0.0.1:27017'}/makaan_admin`,
      }),
    }),
    UsersModule,
    AuthModule,
    ProfileModule,
    SupportModule,
    ContactModule,
    AdminModule,
    AlertsModule,
    LawyersModule,
    AgenciesModule,
    PropertiesModule,
    PlotsModule,
    RecommendationsModule,
    ReelsModule,
    DealsModule,
    DashboardModule,
    ClientQueriesModule,
    FavoritesModule,
  ],
})
export class AppModule {}




