import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ReelDocument = HydratedDocument<Reel>;

export const REEL_CITIES = [
  'Karachi',
  'Hyderabad',
  'Islamabad',
  'Lahore',
  'Rawalpindi',
] as const;

export const REEL_PROJECT_TYPES = [
  'Apartments',
  'Villas',
  'Houses',
  'Plots',
  'Commercial',
  'Farmhouses',
] as const;

export const REEL_PURPOSES = ['Sale', 'Rent'] as const;

export const REEL_MIN_SECONDS = 10;
export const REEL_MAX_SECONDS = 60;

@Schema({
  collection: 'reels',
  versionKey: false,
  id: false,
})
export class Reel {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  agencyId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ required: true, enum: REEL_CITIES })
  city!: string;

  @Prop({ required: true, trim: true })
  area!: string;

  @Prop({ required: true, enum: REEL_PROJECT_TYPES })
  projectType!: string;

  @Prop({ type: String, required: true, enum: REEL_PURPOSES })
  purpose!: (typeof REEL_PURPOSES)[number];

  @Prop({ required: true, trim: true })
  caption!: string;

  @Prop({ type: String, required: true })
  video!: string;

  /** Listing thumbnail / cover frame for GET list UI */
  @Prop({ type: String, default: '', trim: true })
  thumbnail!: string;

  @Prop({
    type: Number,
    required: true,
    min: REEL_MIN_SECONDS,
    max: REEL_MAX_SECONDS,
  })
  durationSec!: number;

  /** true = active/enabled on public feed, false = disabled */
  @Prop({ type: Boolean, required: true, default: true, index: true })
  status!: boolean;

  @Prop({ required: true })
  createdOn!: Date;

  @Prop({ required: true })
  modifiedOn!: Date;
}

export const ReelSchema = SchemaFactory.createForClass(Reel);

ReelSchema.index({ agencyId: 1, modifiedOn: -1 });
ReelSchema.index({ agencyId: 1, status: 1 });
ReelSchema.index({ status: 1, createdOn: -1 });
