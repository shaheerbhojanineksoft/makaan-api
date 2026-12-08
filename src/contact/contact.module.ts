import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { DB_CONNECTION } from '../common/account-type';
import { UsersModule } from '../users/users.module';
import { ContactController } from './contact.controller';
import { ContactService } from './contact.service';
import {
  SupportRequestFromUser,
  SupportRequestFromUserSchema,
} from './schemas/support-request-from-user.schema';

@Module({
  imports: [
    AuthModule,
    UsersModule,
    MongooseModule.forFeature(
      [
        {
          name: SupportRequestFromUser.name,
          schema: SupportRequestFromUserSchema,
        },
      ],
      DB_CONNECTION.admin,
    ),
  ],
  controllers: [ContactController],
  providers: [ContactService],
  exports: [ContactService],
})
export class ContactModule {}
