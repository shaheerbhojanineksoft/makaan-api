import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type PropertyDocument = HydratedDocument<Property>;

export const PROPERTY_KINDS = ['constructed_property', 'plot'] as const;
export type PropertyKind = (typeof PROPERTY_KINDS)[number];

export const PROPERTY_PURPOSES = ['sell', 'rent'] as const;
export type PropertyPurpose = (typeof PROPERTY_PURPOSES)[number];

export const PROPERTY_CITIES = [
  'Karachi',
  'Hyderabad',
  'Islamabad',
  'Lahore',
  'Rawalpindi',
] as const;

export const PROPERTY_TYPE_VALUES = [
  'bungalow',
  'apartment',
  'penthouse',
  'duplex',
  'studio_apartment',
  'shop',
  'office',
  'portion',
  'farmhouse',
  'building',
  'plot',
] as const;

export const SIZE_AREA_VALUES = ['marla', 'kanal', 'sq'] as const;

@Schema({ _id: false })
export class PropertySize {
  @Prop({ required: true, enum: SIZE_AREA_VALUES })
  area!: string;

  @Prop({ required: true })
  unit!: number;
}

@Schema({
  collection: 'properties',
  versionKey: false,
  id: false,
})
export class Property {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  agencyId!: Types.ObjectId;

  @Prop({ required: true, enum: PROPERTY_KINDS, index: true })
  kind!: PropertyKind;

  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ default: '', trim: true })
  projectName!: string;

  @Prop({ required: true, trim: true })
  location!: string;

  @Prop({ required: true, enum: PROPERTY_CITIES })
  city!: string;

  @Prop({ required: true, enum: PROPERTY_TYPE_VALUES })
  propertyType!: string;

  @Prop({ required: true, enum: PROPERTY_PURPOSES })
  purpose!: PropertyPurpose;

  @Prop({ required: true, min: 0 })
  price!: number;

  @Prop({ type: PropertySize, required: true })
  size!: PropertySize;

  @Prop({ type: [String], default: [] })
  images!: string[];

  @Prop({ type: [String], default: [] })
  highlights!: string[];

  @Prop({ required: true, trim: true })
  about!: string;

  @Prop({ type: Number, default: null })
  bedrooms!: number | null;

  @Prop({ type: Number, default: null })
  bathrooms!: number | null;

  @Prop({ type: Number, default: null })
  parking!: number | null;

  @Prop({ type: [String], default: [] })
  amenities!: string[];

  @Prop({ default: '', trim: true })
  plotNo!: string;

  @Prop({ default: '', trim: true })
  dimensions!: string;

  @Prop({ default: '', trim: true })
  ownership!: string;

  @Prop({ default: false })
  possession!: boolean;

  /** true = enabled/active, false = disabled */
  @Prop({ type: Boolean, default: true, index: true })
  status!: boolean;

  @Prop({ required: true })
  createdOn!: Date;

  @Prop({ required: true })
  modifiedOn!: Date;
}

export const PropertySchema = SchemaFactory.createForClass(Property);

PropertySchema.index({ agencyId: 1, createdOn: -1 });
PropertySchema.index({ agencyId: 1, kind: 1, status: 1 });
