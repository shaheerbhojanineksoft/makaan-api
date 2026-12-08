import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SupportRequestFromUserDocument =
  HydratedDocument<SupportRequestFromUser>;

export const USER_SUPPORT_STATUS = [
  'pending',
  'in_review',
  'responded',
] as const;
export type UserSupportStatus = (typeof USER_SUPPORT_STATUS)[number];

@Schema({
  collection: 'support_request_from_users',
  versionKey: false,
  id: false,
})
export class SupportRequestFromUser {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, trim: true, lowercase: true })
  email!: string;

  @Prop({ required: true, trim: true })
  phone!: string;

  @Prop({ required: true, trim: true })
  reason!: string;

  @Prop({ required: true, trim: true })
  message!: string;

  @Prop({ default: 'pending', enum: USER_SUPPORT_STATUS })
  status!: UserSupportStatus;

  @Prop({ required: true })
  createdOn!: Date;

  @Prop({ required: true })
  modifiedOn!: Date;
}

export const SupportRequestFromUserSchema = SchemaFactory.createForClass(
  SupportRequestFromUser,
);
