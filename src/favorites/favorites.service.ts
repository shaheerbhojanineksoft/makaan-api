import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { AccountType, DB_CONNECTION } from '../common/account-type';
import {
  Property,
  type PropertyDocument,
} from '../properties/schemas/property.schema';
import { ToggleFavoriteDto } from './dto/toggle-favorite.dto';
import {
  Favorite,
  type FavoriteDocument,
  type FavoriteKind,
} from './schemas/favorite.schema';

const LISTING_KINDS = new Set<FavoriteKind>(['property', 'plot', 'project']);

function formatSizeLabel(size?: { area?: string; unit?: number } | null) {
  if (!size) return '';
  const unit = size.unit ?? '';
  const area = String(size.area || '')
    .trim()
    .toLowerCase();
  const areaLabel =
    area === 'sq'
      ? 'Sq. Yd'
      : area
        ? area.charAt(0).toUpperCase() + area.slice(1)
        : '';
  return `${unit} ${areaLabel}`.trim();
}

function propertyTypeDisplay(propertyType?: string) {
  const raw = String(propertyType || '').trim();
  if (!raw) return 'Property';
  return raw
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function plotTypeLabel(propertyType?: string) {
  const raw = String(propertyType || '')
    .trim()
    .toLowerCase();
  if (raw.includes('commercial')) return 'Commercial';
  if (raw.includes('farm')) return 'Farmhouse';
  return 'Residential';
}

@Injectable()
export class FavoritesService {
  constructor(
    @InjectModel(Favorite.name, DB_CONNECTION.user)
    private readonly favoriteModel: Model<FavoriteDocument>,
    @InjectModel(Property.name, DB_CONNECTION.agency)
    private readonly propertyModel: Model<PropertyDocument>,
    @InjectConnection(DB_CONNECTION.agency)
    private readonly agencyConnection: Connection,
  ) {}

  private assertUser(type: AccountType) {
    if (type !== 'user') {
      throw new ForbiddenException('Only user accounts can manage favourites');
    }
  }

  private toEntry(doc: FavoriteDocument) {
    const raw = doc.toObject({ virtuals: false }) as Favorite & {
      _id: Types.ObjectId;
    };
    const createdOn = raw.createdOn?.toISOString?.() || raw.createdOn;
    return {
      _id: String(raw._id),
      id: raw.targetId,
      kind: raw.kind,
      targetId: raw.targetId,
      savedAt: createdOn,
      createdOn,
    };
  }

  private toListingCard(doc: PropertyDocument) {
    const raw = doc.toObject({ virtuals: false }) as Property & {
      _id: Types.ObjectId;
    };
    const images = Array.isArray(raw.images) ? raw.images : [];
    const sizeLabel = formatSizeLabel(raw.size);
    const createdOn = raw.createdOn?.toISOString?.() || raw.createdOn;
    const kind = raw.kind === 'plot' ? 'plot' : 'property';

    if (kind === 'plot') {
      return {
        kind,
        id: String(raw._id),
        _id: String(raw._id),
        title: raw.title,
        location: raw.location,
        city: raw.city,
        purpose: raw.purpose,
        price: raw.price,
        size: sizeLabel,
        plotType: plotTypeLabel(raw.propertyType),
        image: images[0] || '',
        images,
        tags: Array.isArray(raw.highlights) ? raw.highlights.slice(0, 4) : [],
        agencyId: String(raw.agencyId),
        agentId: String(raw.agencyId),
        listedAt: createdOn,
      };
    }

    return {
      kind,
      id: String(raw._id),
      _id: String(raw._id),
      title: raw.title,
      location: raw.location,
      city: raw.city,
      purpose: raw.purpose,
      price: raw.price,
      beds: Number(raw.bedrooms) || 0,
      baths: Number(raw.bathrooms) || 0,
      area: sizeLabel,
      propertyType: propertyTypeDisplay(raw.propertyType),
      image: images[0] || '',
      images,
      agencyId: String(raw.agencyId),
      agentId: String(raw.agencyId),
      listedAt: createdOn,
    };
  }

  private async agenciesByIds(agencyIds: string[]) {
    const objectIds = agencyIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    if (!objectIds.length) return new Map<string, Record<string, unknown>>();

    const rows = await this.agencyConnection
      .getClient()
      .db('makaan_agency')
      .collection('users')
      .find({ _id: { $in: objectIds } })
      .project({
        name: 1,
        agency: 1,
        city: 1,
        phone: 1,
        email: 1,
        profilePicture: 1,
        coverImage: 1,
        isFeatured: 1,
        isProfileCompleted: 1,
      })
      .toArray();

    return new Map(
      rows.map((row) => {
        const id = String(row._id);
        const avatar = String(row.profilePicture || '').trim();
        return [
          id,
          {
            id,
            _id: id,
            name: String(row.name || '').trim() || 'Agent',
            agency: String(row.agency || '').trim() || 'Agency',
            city: String(row.city || '').trim(),
            phone: String(row.phone || '').trim(),
            email: String(row.email || '').trim(),
            avatar,
            profilePicture: avatar,
            coverImage: String(row.coverImage || '').trim(),
            verified: Boolean(row.isProfileCompleted),
            isFeatured: Boolean(row.isFeatured),
            starPartner: Boolean(row.isFeatured),
          },
        ];
      }),
    );
  }

  async add(accountId: string, type: AccountType, dto: ToggleFavoriteDto) {
    this.assertUser(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid user account');
    }

    const kind = dto.kind;
    const targetId = String(dto.id || '').trim();
    if (!targetId) {
      throw new BadRequestException('Favourite id is required');
    }

    const existing = await this.favoriteModel
      .findOne({
        userId: new Types.ObjectId(accountId),
        kind,
        targetId,
      })
      .exec();

    if (existing) {
      return { ...this.toEntry(existing), alreadyFavorite: true };
    }

    try {
      const created = await this.favoriteModel.create({
        userId: new Types.ObjectId(accountId),
        kind,
        targetId,
        createdOn: new Date(),
      });
      return { ...this.toEntry(created), alreadyFavorite: false };
    } catch (error) {
      if ((error as { code?: number })?.code === 11000) {
        throw new ConflictException('Already in favourites');
      }
      throw error;
    }
  }

  async remove(accountId: string, type: AccountType, dto: ToggleFavoriteDto) {
    this.assertUser(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid user account');
    }

    const kind = dto.kind;
    const targetId = String(dto.id || '').trim();
    if (!targetId) {
      throw new BadRequestException('Favourite id is required');
    }

    const deleted = await this.favoriteModel
      .findOneAndDelete({
        userId: new Types.ObjectId(accountId),
        kind,
        targetId,
      })
      .exec();

    if (!deleted) {
      throw new NotFoundException('Favourite not found');
    }

    return {
      removed: true,
      kind,
      id: targetId,
      targetId,
    };
  }

  async list(
    accountId: string,
    type: AccountType,
    favoriteType: string = 'ids',
  ) {
    this.assertUser(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid user account');
    }

    const normalized = String(favoriteType || 'ids')
      .trim()
      .toLowerCase();
    if (!['ids', 'listings', 'agencies', 'all'].includes(normalized)) {
      throw new BadRequestException(
        'type must be one of: ids, listings, agencies, all',
      );
    }

    const filter: Record<string, unknown> = {
      userId: new Types.ObjectId(accountId),
    };
    if (normalized === 'listings') {
      filter.kind = { $in: ['property', 'plot', 'project'] };
    } else if (normalized === 'agencies') {
      filter.kind = 'agent';
    }

    const rows = await this.favoriteModel
      .find(filter)
      .sort({ createdOn: -1 })
      .exec();

    const entries = rows.map((row) => this.toEntry(row));

    if (normalized === 'ids' || normalized === 'all') {
      return {
        type: normalized,
        count: entries.length,
        items: entries,
      };
    }

    if (normalized === 'agencies') {
      const agencyIds = entries.map((item) => item.id);
      const agencies = await this.agenciesByIds(agencyIds);
      const items = entries
        .map((entry) => {
          const agency = agencies.get(entry.id);
          if (!agency) return null;
          return {
            ...entry,
            agency,
            agent: agency,
          };
        })
        .filter(Boolean);

      return {
        type: 'agencies',
        count: items.length,
        items,
      };
    }

    // listings — hydrate from agency properties collection
    const listingIds = entries
      .filter((item) => LISTING_KINDS.has(item.kind as FavoriteKind))
      .map((item) => item.id)
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    const properties = listingIds.length
      ? await this.propertyModel
          .find({
            _id: { $in: listingIds },
            status: { $ne: false },
          })
          .exec()
      : [];

    const propertyMap = new Map(
      properties.map((row) => [String(row._id), this.toListingCard(row)]),
    );

    const items = entries
      .map((entry) => {
        const listing = propertyMap.get(entry.id);
        if (!listing) return null;
        return {
          ...entry,
          kind: listing.kind,
          listing,
          property: listing.kind === 'property' ? listing : null,
          plot: listing.kind === 'plot' ? listing : null,
        };
      })
      .filter(Boolean);

    return {
      type: 'listings',
      count: items.length,
      items,
    };
  }
}
