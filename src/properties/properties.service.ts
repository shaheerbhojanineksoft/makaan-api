import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { AccountType, DB_CONNECTION } from '../common/account-type';
import {
  ASK_SUGGESTIONS,
  askClarificationMessage,
  parseAskIntent,
} from './ask-intent.util';
import { AskPropertiesDto } from './dto/ask-properties.dto';
import { CreatePropertyDto } from './dto/create-property.dto';
import { SearchPropertiesDto } from './dto/search-properties.dto';
import {
  Property,
  PROPERTY_TYPE_VALUES,
  type PropertyDocument,
  type PropertyKind,
} from './schemas/property.schema';
import {
  UserAccount,
  UserAccountDocument,
} from '../users/schemas/user.schema';

function countLetters(text: string) {
  return String(text || '').replace(/[^a-zA-Z]/g, '').length;
}

/** true = enabled, false = disabled (also migrates legacy string values). */
function asStatusBoolean(value: unknown): boolean {
  if (value === false || value === 'disabled') return false;
  return true;
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatSizeLabel(size?: { area?: string; unit?: number } | null) {
  if (!size) return '';
  const unit = size.unit ?? '';
  const area = String(size.area || '').trim().toLowerCase();
  const areaLabel =
    area === 'sq'
      ? 'Sq. Yd'
      : area
        ? area.charAt(0).toUpperCase() + area.slice(1)
        : '';
  return `${unit} ${areaLabel}`.trim();
}

function plotTypeLabel(propertyType?: string) {
  const value = String(propertyType || '').trim().toLowerCase();
  if (['shop', 'office', 'building'].includes(value)) return 'Commercial';
  if (value === 'farmhouse') return 'Farmhouse';
  return 'Residential';
}

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  bungalow: 'Bungalow',
  apartment: 'Apartment',
  penthouse: 'Penthouse',
  duplex: 'Duplex',
  studio_apartment: 'Studio Apartment',
  shop: 'Shop',
  office: 'Office',
  portion: 'Portion',
  farmhouse: 'Farmhouse',
  building: 'Building',
  plot: 'Plot',
};

function propertyTypeDisplay(propertyType?: string) {
  const value = String(propertyType || '').trim().toLowerCase();
  return PROPERTY_TYPE_LABELS[value] || propertyType || 'Property';
}

function normalizeSearchPropertyType(raw: string): {
  isPlot: boolean;
  propertyType: string | null;
} {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\/-]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (!cleaned) return { isPlot: false, propertyType: null };
  if (cleaned.includes('plot')) return { isPlot: true, propertyType: 'plot' };

  const aliases: Record<string, string> = {
    house: 'bungalow',
    villa: 'bungalow',
    bungalow: 'bungalow',
    flat: 'apartment',
    apartment: 'apartment',
    'flat apartment': 'apartment',
    penthouse: 'penthouse',
    duplex: 'duplex',
    studio: 'studio_apartment',
    'studio apartment': 'studio_apartment',
    shop: 'shop',
    office: 'office',
    'commercial office': 'office',
    portion: 'portion',
    farmhouse: 'farmhouse',
    'farm house': 'farmhouse',
    building: 'building',
  };

  const mapped = aliases[cleaned] || cleaned.replace(/\s+/g, '_');
  if ((PROPERTY_TYPE_VALUES as readonly string[]).includes(mapped)) {
    return { isPlot: mapped === 'plot', propertyType: mapped };
  }

  return { isPlot: false, propertyType: mapped };
}

/**
 * Loose everyday words:
 * - flat/apartment → apartment-style units
 * - ghar/house/bungalow → any residential home (not shop/office/plot)
 * Explicit penthouse / duplex / studio / shop / etc. stay exact.
 */
function propertyTypesForSearch(propertyType: string | null): string[] | null {
  if (!propertyType || propertyType === 'plot') return null;

  if (propertyType === 'apartment') {
    return ['apartment', 'penthouse', 'duplex', 'studio_apartment'];
  }

  if (propertyType === 'bungalow' || propertyType === 'house') {
    return [
      'bungalow',
      'apartment',
      'penthouse',
      'duplex',
      'studio_apartment',
      'portion',
      'farmhouse',
    ];
  }

  return [propertyType];
}

function formatPricePerUnit(
  price: number,
  size?: { area?: string; unit?: number } | null,
) {
  const units = Number(size?.unit) || 0;
  if (!price || units <= 0) return '';
  const perUnit = Math.round(price / units);
  const area = String(size?.area || '').trim().toLowerCase();
  const suffix =
    area === 'sq' ? 'Sq. Yd' : area ? area.charAt(0).toUpperCase() + area.slice(1) : 'unit';
  return `PKR ${perUnit.toLocaleString('en-PK')} / ${suffix}`;
}

@Injectable()
export class PropertiesService {
  constructor(
    @InjectModel(Property.name, DB_CONNECTION.agency)
    private readonly propertyModel: Model<PropertyDocument>,
    @InjectConnection(DB_CONNECTION.agency)
    private readonly agencyConnection: Connection,
    @InjectModel(UserAccount.name, DB_CONNECTION.user)
    private readonly userModel: Model<UserAccountDocument>,
  ) {}

  private assertAgency(type: AccountType) {
    if (type !== 'agency') {
      throw new ForbiddenException('Only agency accounts can manage properties');
    }
  }

  private toSafe(doc: PropertyDocument) {
    const raw = doc.toObject({ virtuals: false }) as Property & {
      _id: Types.ObjectId;
    };
    const createdOn = raw.createdOn?.toISOString?.() || raw.createdOn;
    const modifiedOn = raw.modifiedOn?.toISOString?.() || raw.modifiedOn;
    const images = Array.isArray(raw.images) ? raw.images : [];

    return {
      _id: String(raw._id),
      id: String(raw._id),
      agencyId: String(raw.agencyId),
      kind: raw.kind,
      title: raw.title,
      projectName: raw.projectName || '',
      location: raw.location,
      city: raw.city,
      propertyType: raw.propertyType,
      purpose: raw.purpose,
      price: raw.price,
      size: raw.size,
      images,
      image: images[0] || '',
      highlights: Array.isArray(raw.highlights) ? raw.highlights : [],
      about: raw.about,
      description: raw.about,
      bedrooms: raw.bedrooms,
      bathrooms: raw.bathrooms,
      parking: raw.parking,
      beds: raw.bedrooms,
      baths: raw.bathrooms,
      amenities: Array.isArray(raw.amenities) ? raw.amenities : [],
      plotNo: raw.plotNo || '',
      dimensions: raw.dimensions || '',
      ownership: raw.ownership || '',
      possession: Boolean(raw.possession),
      status: asStatusBoolean(raw.status),
      disabled: !asStatusBoolean(raw.status),
      createdOn,
      modifiedOn,
      listedAt: createdOn,
    };
  }

  private normalizeAbout(about: string) {
    const trimmed = about.trim();
    const letters = countLetters(trimmed);
    if (letters < 50) {
      throw new BadRequestException(
        `About text needs at least 50 alphabets (currently ${letters}).`,
      );
    }
    if (letters > 500) {
      throw new BadRequestException(
        `About text allows maximum 500 alphabets (currently ${letters}).`,
      );
    }
    return trimmed;
  }

  private async findOwnedOrThrow(accountId: string, propertyId: string) {
    if (!Types.ObjectId.isValid(propertyId)) {
      throw new NotFoundException('Property not found');
    }

    const row = await this.propertyModel
      .findOne({
        _id: new Types.ObjectId(propertyId),
        agencyId: new Types.ObjectId(accountId),
      })
      .exec();

    if (!row) throw new NotFoundException('Property not found');
    return row;
  }

  private buildDoc(
    agencyId: string,
    dto: CreatePropertyDto,
    kind: PropertyKind,
    options?: {
      createdOn?: Date;
      status?: boolean;
    },
  ) {
    const now = new Date();
    const about = this.normalizeAbout(dto.about);
    const images = (dto.images || [])
      .map((item) => String(item || '').trim())
      .filter(Boolean)
      .slice(0, 10);
    if (!images.length) {
      throw new BadRequestException('At least one image is required');
    }

    const highlights = (dto.highlights || [])
      .map((item) => String(item || '').trim())
      .filter(Boolean)
      .slice(0, 8);

    const base = {
      agencyId: new Types.ObjectId(agencyId),
      kind,
      title: dto.title.trim(),
      location: dto.location.trim(),
      city: dto.city,
      purpose: dto.purpose,
      price: Number(dto.price) || 0,
      size: {
        area: dto.size.area,
        unit: Number(dto.size.unit),
      },
      images,
      highlights,
      about,
      status:
        options?.status === undefined ? true : asStatusBoolean(options.status),
      createdOn: options?.createdOn || now,
      modifiedOn: now,
      projectName: '',
      propertyType: 'plot',
      bedrooms: null as number | null,
      bathrooms: null as number | null,
      parking: null as number | null,
      amenities: [] as string[],
      plotNo: '',
      dimensions: '',
      ownership: '',
      possession: false,
    };

    if (kind === 'constructed_property') {
      if (dto.bedrooms === undefined || dto.bedrooms === null) {
        throw new BadRequestException('Bedrooms is required');
      }
      if (dto.propertyType === 'plot') {
        throw new BadRequestException(
          'Constructed property cannot use propertyType plot',
        );
      }
      return {
        ...base,
        projectName: String(dto.projectName || '').trim(),
        propertyType: dto.propertyType,
        bedrooms: Number(dto.bedrooms) || 0,
        bathrooms:
          dto.bathrooms === undefined || dto.bathrooms === null
            ? null
            : Number(dto.bathrooms) || 0,
        parking:
          dto.parking === undefined || dto.parking === null
            ? null
            : Number(dto.parking) || 0,
        amenities: (dto.amenities || [])
          .map((item) => String(item || '').trim())
          .filter(Boolean)
          .slice(0, 40),
      };
    }

    return {
      ...base,
      propertyType: 'plot',
      plotNo: String(dto.plotNo || '').trim(),
      dimensions: String(dto.dimensions || '').trim(),
      ownership: String(dto.ownership || '').trim(),
      possession: Boolean(dto.possession),
    };
  }

  async create(
    accountId: string,
    type: AccountType,
    dto: CreatePropertyDto,
  ) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const created = await this.propertyModel.create(
      this.buildDoc(accountId, dto, dto.kind),
    );
    return this.toSafe(created);
  }

  async listMine(accountId: string, type: AccountType) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const rows = await this.propertyModel
      .find({ agencyId: new Types.ObjectId(accountId) })
      .sort({ createdOn: -1 })
      .exec();

    return rows.map((row) => this.toSafe(row));
  }

  async getMine(accountId: string, type: AccountType, propertyId: string) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, propertyId);
    return this.toSafe(row);
  }

  async update(
    accountId: string,
    type: AccountType,
    propertyId: string,
    dto: CreatePropertyDto,
  ) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, propertyId);
    const next = this.buildDoc(accountId, dto, dto.kind, {
      createdOn: row.createdOn,
      status: row.status,
    });

    row.set(next);
    await row.save();
    return this.toSafe(row);
  }

  async remove(accountId: string, type: AccountType, propertyId: string) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, propertyId);
    await row.deleteOne();
    return { deleted: true, _id: propertyId };
  }

  private toDiscoverPlotCard(doc: PropertyDocument) {
    const base = this.toSafe(doc);
    const sizeLabel = formatSizeLabel(base.size);
    const tags = [...(base.highlights || [])];
    if (base.possession && !tags.some((tag) => /possession/i.test(tag))) {
      tags.unshift('Possession');
    }

    return {
      ...base,
      size: sizeLabel || base.size,
      sizeRaw: base.size,
      plotType: plotTypeLabel(base.propertyType),
      pricePerUnit: formatPricePerUnit(Number(base.price) || 0, base.size),
      tags: tags.slice(0, 4),
      image: base.image || '',
      agentId: base.agencyId,
    };
  }

  private toFreshPropertyCard(
    doc: PropertyDocument,
    agency?: { name?: string; agency?: string } | null,
  ) {
    const base = this.toSafe(doc);
    const sizeLabel = formatSizeLabel(base.size);

    return {
      ...base,
      area: sizeLabel,
      size: sizeLabel || base.size,
      sizeRaw: base.size,
      propertyType: propertyTypeDisplay(base.propertyType),
      propertyTypeRaw: base.propertyType,
      image: base.image || '',
      beds: Number(base.beds) || 0,
      baths: Number(base.baths) || 0,
      agentId: base.agencyId,
      agent: {
        id: base.agencyId,
        name: String(agency?.name || '').trim() || 'Agent',
        agency: String(agency?.agency || '').trim() || 'Agency',
      },
    };
  }

  private async resolveCity(
    cityInput?: string,
    account?: CurrentAccountPayload | null,
  ) {
    let city = String(cityInput || '').trim();
    if (!city && account?.type === 'user' && account.accountId) {
      const user = await this.userModel.findById(account.accountId).exec();
      city = String(user?.city || '').trim();
    }
    return city;
  }

  private async listDiscoverByKind(
    kind: PropertyKind,
    options: {
      city?: string;
      account?: CurrentAccountPayload | null;
      limit?: number;
    },
  ) {
    const limit = Math.min(Math.max(Number(options.limit) || 8, 1), 24);
    const city = await this.resolveCity(options.city, options.account || null);

    const selected: PropertyDocument[] = [];
    const seen = new Set<string>();
    const baseFilter = {
      kind,
      status: { $ne: false },
    };

    if (city) {
      const cityRows = await this.propertyModel
        .find({
          ...baseFilter,
          city: new RegExp(`^${escapeRegex(city)}$`, 'i'),
        })
        .sort({ createdOn: -1 })
        .limit(limit)
        .exec();

      for (const row of cityRows) {
        selected.push(row);
        seen.add(String(row._id));
      }
    }

    if (selected.length < limit) {
      const excludeIds = [...seen]
        .filter((id) => Types.ObjectId.isValid(id))
        .map((id) => new Types.ObjectId(id));

      const recentRows = await this.propertyModel
        .find({
          ...baseFilter,
          ...(excludeIds.length ? { _id: { $nin: excludeIds } } : {}),
        })
        .sort({ createdOn: -1 })
        .limit(limit - selected.length)
        .exec();

      selected.push(...recentRows);
    }

    return { city: city || null, prioritizedByCity: Boolean(city), selected };
  }

  private async agenciesByIds(agencyIds: string[]) {
    const objectIds = agencyIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    if (!objectIds.length) {
      return new Map<
        string,
        {
          id: string;
          name?: string;
          agency?: string;
          phone?: string;
          whatsapp?: string;
          email?: string;
          avatar?: string;
          city?: string;
          responseTime?: string;
        }
      >();
    }

    const rows = await this.agencyConnection
      .getClient()
      .db('makaan_agency')
      .collection('users')
      .find({ _id: { $in: objectIds } })
      .project({
        name: 1,
        agency: 1,
        phone: 1,
        whatsapp: 1,
        email: 1,
        profilePicture: 1,
        city: 1,
        responseTime: 1,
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
            name: String(row.name || '').trim(),
            agency: String(row.agency || '').trim(),
            phone: String(row.phone || '').trim(),
            whatsapp: String(row.whatsapp || '').trim(),
            email: String(row.email || '').trim(),
            avatar,
            city: String(row.city || '').trim(),
            responseTime: String(row.responseTime || '').trim(),
          },
        ];
      }),
    );
  }

  private toPublicAgent(
    agency?: {
      id?: string;
      name?: string;
      agency?: string;
      phone?: string;
      whatsapp?: string;
      email?: string;
      avatar?: string;
      city?: string;
      responseTime?: string;
    } | null,
    agencyId = '',
  ) {
    return {
      id: String(agency?.id || agencyId || ''),
      name: String(agency?.name || '').trim() || 'Agent',
      agency: String(agency?.agency || '').trim() || 'Agency',
      phone: String(agency?.phone || '').trim(),
      whatsapp: String(agency?.whatsapp || agency?.phone || '').trim(),
      email: String(agency?.email || '').trim(),
      avatar: String(agency?.avatar || '').trim(),
      city: String(agency?.city || '').trim(),
      responseTime:
        String(agency?.responseTime || '').trim() || 'Usually within a day',
    };
  }

  private toPublicPropertyDetail(
    doc: PropertyDocument,
    agency?: {
      id?: string;
      name?: string;
      agency?: string;
      phone?: string;
      whatsapp?: string;
      email?: string;
      avatar?: string;
      city?: string;
      responseTime?: string;
    } | null,
  ) {
    const card = this.toFreshPropertyCard(doc, agency);
    const images = Array.isArray(card.images) ? card.images : [];
    const agent = this.toPublicAgent(agency, card.agencyId);

    return {
      ...card,
      images,
      gallery: images,
      description: String(card.description || card.about || '').trim(),
      agent,
      agentId: card.agencyId,
    };
  }

  private toPublicPlotDetail(
    doc: PropertyDocument,
    agency?: {
      id?: string;
      name?: string;
      agency?: string;
      phone?: string;
      whatsapp?: string;
      email?: string;
      avatar?: string;
      city?: string;
      responseTime?: string;
    } | null,
  ) {
    const card = this.toDiscoverPlotCard(doc);
    const images = Array.isArray(card.images) ? card.images : [];
    const agent = this.toPublicAgent(agency, card.agencyId);
    const possessionLabel = card.possession
      ? 'Possession available'
      : 'Possession pending';

    return {
      ...card,
      images,
      gallery: images.length ? images : card.image ? [card.image] : [],
      description: String(card.description || card.about || '').trim(),
      plotNumber: String(card.plotNo || '').trim() || '—',
      block: String(card.projectName || '').trim() || '—',
      possession: possessionLabel,
      possessionReady: Boolean(card.possession),
      ownership: String(card.ownership || '').trim() || '—',
      developmentCharges: '—',
      listedOn: card.listedAt || card.createdOn || null,
      updatedOn: card.modifiedOn || card.listedAt || null,
      features: Array.isArray(card.amenities) ? card.amenities : [],
      nearby: [],
      documents: [],
      agent,
      agentId: card.agencyId,
    };
  }

  async getPublicById(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Listing not found');
    }

    const row = await this.propertyModel
      .findOne({
        _id: new Types.ObjectId(id),
        status: { $ne: false },
      })
      .exec();

    if (!row) {
      throw new NotFoundException('Listing not found');
    }

    const agencies = await this.agenciesByIds([String(row.agencyId)]);
    const agency = agencies.get(String(row.agencyId)) || null;

    if (row.kind === 'plot') {
      return this.toPublicPlotDetail(row, agency);
    }

    return this.toPublicPropertyDetail(row, agency);
  }

  async listDiscoverPlots(options: {
    city?: string;
    account?: CurrentAccountPayload | null;
    limit?: number;
  }) {
    const result = await this.listDiscoverByKind('plot', options);
    return {
      city: result.city,
      prioritizedByCity: result.prioritizedByCity,
      items: result.selected.map((row) => this.toDiscoverPlotCard(row)),
    };
  }

  async listFreshConstructedProperties(options: {
    city?: string;
    account?: CurrentAccountPayload | null;
    limit?: number;
  }) {
    const result = await this.listDiscoverByKind(
      'constructed_property',
      options,
    );
    const agencyIds = [
      ...new Set(result.selected.map((row) => String(row.agencyId))),
    ];
    const agencies = await this.agenciesByIds(agencyIds);

    return {
      city: result.city,
      prioritizedByCity: result.prioritizedByCity,
      items: result.selected.map((row) => {
        const agency = agencies.get(String(row.agencyId));
        return this.toFreshPropertyCard(row, agency || null);
      }),
    };
  }

  async searchListings(dto: SearchPropertiesDto) {
    const purpose = dto.purpose === 'rent' ? 'rent' : 'sell';
    const city = String(dto.city || '').trim();
    const area = String(dto.area || '').trim();
    const budget = Number(dto.budget);
    const limit = Math.min(Math.max(Number(dto.limit) || 48, 1), 100);
    const { isPlot, propertyType } = normalizeSearchPropertyType(
      dto.propertyType,
    );

    const filter: Record<string, unknown> = {
      status: { $ne: false },
      purpose,
      city: new RegExp(`^${escapeRegex(city)}$`, 'i'),
      price: { $lte: budget },
      kind: isPlot ? 'plot' : 'constructed_property',
    };

    if (area) {
      filter.location = new RegExp(escapeRegex(area), 'i');
    }

    const typeGroup = propertyTypesForSearch(propertyType);
    if (!isPlot && typeGroup?.length) {
      filter.propertyType =
        typeGroup.length === 1 ? typeGroup[0] : { $in: typeGroup };
    }

    const beds =
      !isPlot && dto.beds != null && Number(dto.beds) > 0
        ? Number(dto.beds)
        : null;
    const baths =
      !isPlot && dto.baths != null && Number(dto.baths) > 0
        ? Number(dto.baths)
        : null;

    if (beds != null) {
      filter.bedrooms = { $gte: beds };
    }
    if (baths != null) {
      filter.bathrooms = { $gte: baths };
    }

    const rows = await this.propertyModel
      .find(filter)
      .sort({ createdOn: -1 })
      .limit(limit)
      .exec();

    const agencyIds = [...new Set(rows.map((row) => String(row.agencyId)))];
    const agencies = await this.agenciesByIds(agencyIds);

    const items = rows.map((row) => {
      if (row.kind === 'plot') return this.toDiscoverPlotCard(row);
      const agency = agencies.get(String(row.agencyId));
      return this.toFreshPropertyCard(row, agency || null);
    });

    return {
      purpose: dto.purpose,
      mappedPurpose: purpose,
      city,
      area,
      propertyType: dto.propertyType,
      budget,
      beds,
      baths,
      kind: isPlot ? 'plot' : 'constructed_property',
      count: items.length,
      items,
    };
  }

  /**
   * Ask Makan: plain text → understood filters → same listing search.
   * Returns needsClarification instead of throwing when the query is too vague.
   */
  async askListings(dto: AskPropertiesDto) {
    const understood = parseAskIntent(dto.query);
    const clarification = askClarificationMessage(understood);

    if (clarification) {
      return {
        needsClarification: true,
        message: clarification,
        understood,
        suggestions: ASK_SUGGESTIONS,
        kind: null,
        count: 0,
        items: [],
      };
    }

    const search = await this.searchListings({
      purpose: understood.purpose,
      city: understood.city,
      area: understood.area || '',
      propertyType: understood.propertyType,
      budget: understood.budget,
      beds: understood.beds ?? undefined,
      baths: understood.baths ?? undefined,
    });

    const headline =
      search.count === 0
        ? 'I understood your request, but no listings matched. Try another area or budget.'
        : search.count === 1
          ? 'Great match — here is 1 listing for you.'
          : `Nice — I found ${search.count} listings for you.`;

    return {
      needsClarification: false,
      message: headline,
      understood,
      suggestions: ASK_SUGGESTIONS,
      ...search,
    };
  }
}
