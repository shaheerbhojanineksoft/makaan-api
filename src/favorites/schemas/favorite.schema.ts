import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type FavoriteDocument = HydratedDocument<Favorite>;

export const FAVORITE_KINDS = [
  'property',
  'plot',
  'project',
  'agent',
] as const;
export type FavoriteKind = (typeof FAVORITE_KINDS)[number];

@Schema({
  collection: 'favorites',
  versionKey: false,
  id: false,
})
export class Favorite {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true, enum: FAVORITE_KINDS, index: true })
  kind!: FavoriteKind;

  /** Listing / agency id (Mongo ObjectId string, or project slug) */
  @Prop({ required: true, trim: true, index: true })
  targetId!: string;

  @Prop({ type: Date, required: true, index: true })
  createdOn!: Date;
}

export const FavoriteSchema = SchemaFactory.createForClass(Favorite);

FavoriteSchema.index(
  { userId: 1, kind: 1, targetId: 1 },
  { unique: true },
);
FavoriteSchema.index({ userId: 1, createdOn: -1 });
