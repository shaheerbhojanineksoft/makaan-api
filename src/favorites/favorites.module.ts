import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { DB_CONNECTION } from '../common/account-type';
import { Property, PropertySchema } from '../properties/schemas/property.schema';
import { FavoritesController } from './favorites.controller';
import { FavoritesService } from './favorites.service';
import { Favorite, FavoriteSchema } from './schemas/favorite.schema';

@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature(
      [{ name: Favorite.name, schema: FavoriteSchema }],
      DB_CONNECTION.user,
    ),
    MongooseModule.forFeature(
      [{ name: Property.name, schema: PropertySchema }],
      DB_CONNECTION.agency,
    ),
  ],
  controllers: [FavoritesController],
  providers: [FavoritesService],
  exports: [FavoritesService],
})
export class FavoritesModule {}
