import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ClientQueryDocument = HydratedDocument<ClientQuery>;

@Schema({ _id: false })
export class ClientQueryAgencyInfo {
  @Prop({ type: Types.ObjectId, required: true })
  id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: String, default: '', trim: true })
  ownerName!: string;
}

@Schema({ _id: false })
export class ClientQueryPropertyInfo {
  @Prop({ type: Types.ObjectId, required: true })
  id!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: String, required: true, trim: true })
  purpose!: string;
}

@Schema({
  collection: 'client_queries',
  versionKey: false,
  id: false,
})
export class ClientQuery {
  @Prop({ type: Date, required: true, index: true })
  createdOn!: Date;

  @Prop({ type: String, required: true, trim: true })
  fullName!: string;

  @Prop({ type: String, required: true, trim: true })
  phoneNumber!: string;

  @Prop({ type: String, default: '', trim: true, lowercase: true })
  emailAddress!: string;

  @Prop({ type: String, default: '', trim: true })
  message!: string;

  @Prop({ type: String, default: '', trim: true })
  bestTimeToCall!: string;

  @Prop({ type: Boolean, required: true })
  termsAndCondition!: boolean;

  @Prop({ type: Types.ObjectId, default: null, index: true })
  userId!: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, required: true, index: true })
  agencyId!: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true })
  agencyName!: string;

  @Prop({ type: ClientQueryAgencyInfo, required: true })
  agencyInfo!: ClientQueryAgencyInfo;

  @Prop({ type: ClientQueryPropertyInfo, required: true })
  propertyInfo!: ClientQueryPropertyInfo;
}

export const ClientQuerySchema = SchemaFactory.createForClass(ClientQuery);

ClientQuerySchema.index({ agencyId: 1, createdOn: -1 });
ClientQuerySchema.index({ userId: 1, createdOn: -1 });
ClientQuerySchema.index({ 'propertyInfo.id': 1, createdOn: -1 });
ClientQuerySchema.index(
  { userId: 1, 'propertyInfo.id': 1 },
  { unique: true, partialFilterExpression: { userId: { $type: 'objectId' } } },
);
ClientQuerySchema.index({ phoneNumber: 1, 'propertyInfo.id': 1 });
