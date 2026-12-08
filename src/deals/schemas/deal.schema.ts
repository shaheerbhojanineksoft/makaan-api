import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type DealDocument = HydratedDocument<Deal>;

export const DEAL_TYPES = ['buy', 'rental'] as const;
export type DealType = (typeof DEAL_TYPES)[number];

@Schema({ _id: false })
export class DealBroker {
  @Prop({ type: String, required: true, trim: true })
  name!: string;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  commission!: number;
}

@Schema({ _id: false })
export class DealExpense {
  @Prop({ type: String, required: true, trim: true })
  key!: string;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  value!: number;
}

@Schema({
  collection: 'deals',
  versionKey: false,
  id: false,
})
export class Deal {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  agencyId!: Types.ObjectId;

  @Prop({ type: String, required: true, enum: DEAL_TYPES })
  dealType!: DealType;

  @Prop({ type: Date, required: true, index: true })
  dealDate!: Date;

  @Prop({ type: String, required: true, trim: true })
  client1Name!: string;

  @Prop({ type: String, default: '', trim: true })
  client2Name!: string;

  @Prop({ type: String, required: true, trim: true })
  dealOn!: string;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  brokerageAmount!: number;

  @Prop({ type: Number, required: true, min: 0, default: 0 })
  dealAmount!: number;

  @Prop({ type: [DealBroker], default: [] })
  brokers!: DealBroker[];

  @Prop({ type: [DealExpense], default: [] })
  expenses!: DealExpense[];

  @Prop({ type: Date, required: true })
  createdOn!: Date;

  @Prop({ type: Date, required: true })
  modifiedOn!: Date;
}

export const DealSchema = SchemaFactory.createForClass(Deal);

DealSchema.index({ agencyId: 1, dealDate: -1 });
