import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AccountType, DB_CONNECTION } from '../common/account-type';
import {
  AgencyAccount,
  type AgencyAccountDocument,
} from '../users/schemas/agency.schema';
import { CreateRecommendationDto } from './dto/create-recommendation.dto';
import { DiscoverRecommendationsDto } from './dto/discover-recommendations.dto';
import {
  RECOMMENDATION_CATEGORIES,
  RECOMMENDATION_CITIES,
  Recommendation,
  type RecommendationDocument,
  type RecommendationStatus,
} from './schemas/recommendation.schema';

function escapeRegex(value: string) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

@Injectable()
export class RecommendationsService {
  constructor(
    @InjectModel(Recommendation.name, DB_CONNECTION.agency)
    private readonly recommendationModel: Model<RecommendationDocument>,
    @InjectModel(AgencyAccount.name, DB_CONNECTION.agency)
    private readonly agencyModel: Model<AgencyAccountDocument>,
  ) {}

  private assertAgency(type: AccountType) {
    if (type !== 'agency') {
      throw new ForbiddenException(
        'Only agency accounts can manage recommendations',
      );
    }
  }

  private toSafe(doc: RecommendationDocument) {
    const raw = doc.toObject({ virtuals: false }) as Recommendation & {
      _id: Types.ObjectId;
    };
    const createdOn = raw.createdOn?.toISOString?.() || raw.createdOn;
    const modifiedOn = raw.modifiedOn?.toISOString?.() || raw.modifiedOn;
    const publishedAt = raw.publishedAt
      ? raw.publishedAt.toISOString?.() || raw.publishedAt
      : null;
    const content = Array.isArray(raw.content)
      ? raw.content.map((item) => ({
          heading: item.heading,
          value: item.value,
        }))
      : [];

    return {
      _id: String(raw._id),
      id: String(raw._id),
      agencyId: String(raw.agencyId),
      image: raw.image,
      coverImage: raw.image,
      title: raw.title,
      projectName: raw.projectName || '',
      category: raw.category,
      location: raw.location,
      city: raw.city,
      content,
      status: raw.status,
      publishedAt,
      createdOn,
      modifiedOn,
      createdAt: createdOn,
      updatedAt: modifiedOn,
    };
  }

  private normalizeContent(content: CreateRecommendationDto['content']) {
    const blocks = (content || [])
      .map((item) => ({
        heading: String(item.heading || '').trim(),
        value: String(item.value || '').trim(),
      }))
      .filter((item) => item.heading || item.value)
      .slice(0, 3);

    if (!blocks.length) {
      throw new BadRequestException('Add at least 1 content block');
    }
    if (blocks.some((item) => !item.heading || !item.value)) {
      throw new BadRequestException(
        'Each content block needs both heading and value',
      );
    }
    return blocks;
  }

  private buildDoc(
    agencyId: string,
    dto: CreateRecommendationDto,
    options?: {
      createdOn?: Date;
      publishedAt?: Date | null;
      previousStatus?: RecommendationStatus;
    },
  ) {
    const now = new Date();
    const status = dto.status;
    const content = this.normalizeContent(dto.content);
    let publishedAt = options?.publishedAt ?? null;

    if (status === 'published') {
      publishedAt = publishedAt || now;
    } else if (status === 'draft' && options?.previousStatus !== 'published') {
      publishedAt = null;
    }

    return {
      agencyId: new Types.ObjectId(agencyId),
      image: dto.image.trim(),
      title: dto.title.trim(),
      projectName: String(dto.projectName || '').trim(),
      category: dto.category,
      location: dto.location.trim(),
      city: dto.city,
      content,
      status,
      publishedAt,
      createdOn: options?.createdOn || now,
      modifiedOn: now,
    };
  }

  private async findOwnedOrThrow(accountId: string, recommendationId: string) {
    if (!Types.ObjectId.isValid(recommendationId)) {
      throw new NotFoundException('Recommendation not found');
    }

    const row = await this.recommendationModel
      .findOne({
        _id: new Types.ObjectId(recommendationId),
        agencyId: new Types.ObjectId(accountId),
      })
      .exec();

    if (!row) throw new NotFoundException('Recommendation not found');
    return row;
  }

  async create(
    accountId: string,
    type: AccountType,
    dto: CreateRecommendationDto,
  ) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const created = await this.recommendationModel.create(
      this.buildDoc(accountId, dto),
    );
    return this.toSafe(created);
  }

  async listMine(accountId: string, type: AccountType) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const rows = await this.recommendationModel
      .find({ agencyId: new Types.ObjectId(accountId) })
      .sort({ modifiedOn: -1 })
      .exec();

    return rows.map((row) => this.toSafe(row));
  }

  async getMine(accountId: string, type: AccountType, recommendationId: string) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, recommendationId);
    return this.toSafe(row);
  }

  async update(
    accountId: string,
    type: AccountType,
    recommendationId: string,
    dto: CreateRecommendationDto,
  ) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, recommendationId);
    if (row.status !== 'draft') {
      throw new BadRequestException('Only draft recommendations can be edited');
    }

    const next = this.buildDoc(accountId, dto, {
      createdOn: row.createdOn,
      publishedAt: row.publishedAt,
      previousStatus: row.status,
    });

    row.set(next);
    await row.save();
    return this.toSafe(row);
  }

  async remove(accountId: string, type: AccountType, recommendationId: string) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, recommendationId);
    await row.deleteOne();
    return { deleted: true, _id: recommendationId };
  }

  private async agenciesByIds(agencyIds: string[]) {
    const objectIds = agencyIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    if (!objectIds.length) {
      return new Map<string, AgencyAccountDocument>();
    }

    const rows = await this.agencyModel
      .find({ _id: { $in: objectIds } })
      .exec();

    return new Map(rows.map((row) => [String(row._id), row]));
  }

  private descriptionFromContent(
    content: Array<{ heading?: string; value?: string }>,
  ) {
    const blocks = Array.isArray(content) ? content : [];
    const first = blocks.find((item) => String(item?.value || '').trim());
    return String(first?.value || '').trim();
  }

  private toPublicCard(
    doc: RecommendationDocument,
    agency: AgencyAccountDocument | null,
  ) {
    const base = this.toSafe(doc);
    const agencyId = base.agencyId;
    const avatar = String(
      (agency as { profilePicture?: string } | null)?.profilePicture || '',
    ).trim();
    const agentName = String(agency?.name || '').trim() || 'Agent';
    const agencyName = String(agency?.agency || '').trim() || 'Agency';

    return {
      ...base,
      coverImage: base.image,
      description: this.descriptionFromContent(base.content),
      demandLevel: 'Medium',
      agent: {
        id: agencyId,
        name: agentName,
        agency: agencyName,
        avatar,
        verified: Boolean(agency?.isProfileCompleted),
      },
      relatedProject: base.projectName
        ? {
            name: base.projectName,
            city: base.city,
            location: base.location,
          }
        : null,
    };
  }

  /**
   * Public feed for What Our Agents Recommend.
   * Default (no filters) = all published recommendations.
   */
  async listPublished(query: DiscoverRecommendationsDto) {
    const category = String(query.category || '').trim();
    const city = String(query.city || '').trim();
    const area = String(query.area || '').trim();
    const q = String(query.q || '').trim();

    const filter: Record<string, unknown> = {
      status: 'published',
    };

    if (category) filter.category = category;
    if (city) filter.city = city;
    if (area) {
      filter.location = new RegExp(escapeRegex(area), 'i');
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { title: rx },
        { projectName: rx },
        { city: rx },
        { location: rx },
        { category: rx },
        { 'content.heading': rx },
        { 'content.value': rx },
      ];
    }

    const rows = await this.recommendationModel
      .find(filter)
      .sort({ publishedAt: -1, createdOn: -1 })
      .exec();

    const agencyIds = [...new Set(rows.map((row) => String(row.agencyId)))];
    const agencies = await this.agenciesByIds(agencyIds);
    const items = rows.map((row) =>
      this.toPublicCard(row, agencies.get(String(row.agencyId)) || null),
    );

    const areas = [
      ...new Set(
        items
          .map((item) => String(item.location || '').trim())
          .filter(Boolean),
      ),
    ].sort((a, b) => a.localeCompare(b));

    return {
      count: items.length,
      items,
      filters: {
        categories: [...RECOMMENDATION_CATEGORIES],
        cities: [...RECOMMENDATION_CITIES],
        areas,
      },
    };
  }

  async getPublished(recommendationId: string) {
    if (!Types.ObjectId.isValid(recommendationId)) {
      throw new NotFoundException('Recommendation not found');
    }

    const row = await this.recommendationModel
      .findOne({
        _id: new Types.ObjectId(recommendationId),
        status: 'published',
      })
      .exec();

    if (!row) throw new NotFoundException('Recommendation not found');

    const agencies = await this.agenciesByIds([String(row.agencyId)]);
    return this.toPublicCard(
      row,
      agencies.get(String(row.agencyId)) || null,
    );
  }
}
