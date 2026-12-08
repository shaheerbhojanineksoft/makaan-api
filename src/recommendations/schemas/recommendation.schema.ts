import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type RecommendationDocument = HydratedDocument<Recommendation>;

export const RECOMMENDATION_STATUSES = ['draft', 'published'] as const;
export type RecommendationStatus = (typeof RECOMMENDATION_STATUSES)[number];

export const RECOMMENDATION_CATEGORIES = [
  'Upcoming Projects',
  'Trending Projects',
  'High-Demand Locations',
  'Investment Opportunities',
  'Market Insights',
] as const;

export const RECOMMENDATION_CITIES = [
  'Karachi',
  'Hyderabad',
  'Islamabad',
  'Lahore',
  'Rawalpindi',
] as const;

@Schema({ _id: false })
export class RecommendationContentBlock {
  @Prop({ required: true, trim: true })
  heading!: string;

  @Prop({ required: true, trim: true })
  value!: string;
}

@Schema({
  collection: 'recommendations',
  versionKey: false,
  id: false,
})
export class Recommendation {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  agencyId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  image!: string;

  @Prop({ required: true, trim: true })
  title!: string;

  @Prop({ default: '', trim: true })
  projectName!: string;

  @Prop({ required: true, enum: RECOMMENDATION_CATEGORIES })
  category!: string;

  @Prop({ required: true, trim: true })
  location!: string;

  @Prop({ required: true, enum: RECOMMENDATION_CITIES })
  city!: string;

  @Prop({
    type: [RecommendationContentBlock],
    default: [],
  })
  content!: RecommendationContentBlock[];

  @Prop({ required: true, enum: RECOMMENDATION_STATUSES, index: true })
  status!: RecommendationStatus;

  @Prop({ type: Date, default: null })
  publishedAt!: Date | null;

  @Prop({ required: true })
  createdOn!: Date;

  @Prop({ required: true })
  modifiedOn!: Date;
}

export const RecommendationSchema =
  SchemaFactory.createForClass(Recommendation);

RecommendationSchema.index({ agencyId: 1, createdOn: -1 });
RecommendationSchema.index({ agencyId: 1, status: 1 });
RecommendationSchema.index({ status: 1, publishedAt: -1 });
RecommendationSchema.index({ status: 1, city: 1, category: 1 });
