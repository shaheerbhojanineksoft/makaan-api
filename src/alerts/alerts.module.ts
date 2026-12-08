import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { AlertsController } from './alerts.controller';

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [AlertsController],
})
export class AlertsModule {}
