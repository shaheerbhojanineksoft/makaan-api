import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PropertiesModule } from '../properties/properties.module';
import { UsersModule } from '../users/users.module';
import { PlotsController } from './plots.controller';

@Module({
  imports: [AuthModule, UsersModule, PropertiesModule],
  controllers: [PlotsController],
})
export class PlotsModule {}
