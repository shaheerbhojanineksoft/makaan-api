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
import { CreateClientQueryDto } from './dto/create-client-query.dto';
import {
  ClientQuery,
  type ClientQueryDocument,
} from './schemas/client-query.schema';

@Injectable()
export class ClientQueriesService {
  constructor(
    @InjectModel(ClientQuery.name, DB_CONNECTION.agency)
    private readonly clientQueryModel: Model<ClientQueryDocument>,
    @InjectConnection(DB_CONNECTION.agency)
    private readonly agencyConnection: Connection,
  ) {}

  private toSafe(doc: ClientQueryDocument) {
    const raw = doc.toObject({ virtuals: false }) as ClientQuery & {
      _id: Types.ObjectId;
    };
    const createdOn = raw.createdOn?.toISOString?.() || raw.createdOn;
    const agencyInfo = raw.agencyInfo
      ? {
          id: String(raw.agencyInfo.id),
          name: String(raw.agencyInfo.name || '').trim(),
          ownerName: String(raw.agencyInfo.ownerName || '').trim(),
        }
      : null;
    const propertyInfo = raw.propertyInfo
      ? {
          id: String(raw.propertyInfo.id),
          title: String(raw.propertyInfo.title || '').trim(),
          purpose: String(raw.propertyInfo.purpose || '').trim(),
        }
      : null;

    return {
      _id: String(raw._id),
      id: String(raw._id),
      createdOn,
      createdAt: createdOn,
      fullName: raw.fullName,
      name: raw.fullName,
      phoneNumber: raw.phoneNumber,
      phone: raw.phoneNumber,
      emailAddress: raw.emailAddress || '',
      email: raw.emailAddress || '',
      message: raw.message || '',
      bestTimeToCall: raw.bestTimeToCall || '',
      preferredTime: raw.bestTimeToCall || '',
      termsAndCondition: Boolean(raw.termsAndCondition),
      userId: raw.userId ? String(raw.userId) : null,
      agencyId: String(raw.agencyId),
      agencyName: raw.agencyName,
      agencyInfo,
      propertyInfo,
    };
  }

  private async assertAgencyExists(agencyId: string) {
    if (!Types.ObjectId.isValid(agencyId)) {
      throw new BadRequestException('Invalid agencyInfo.id');
    }

    const agency = await this.agencyConnection
      .getClient()
      .db('makaan_agency')
      .collection('users')
      .findOne(
        { _id: new Types.ObjectId(agencyId) },
        { projection: { agency: 1, name: 1, email: 1 } },
      );

    if (!agency) {
      throw new NotFoundException('Agency not found');
    }

    return agency;
  }

  private normalizePurpose(purpose: string) {
    const value = String(purpose || '')
      .trim()
      .toLowerCase();
    if (value === 'rent') return 'rent';
    if (value === 'sale' || value === 'sell') return 'sell';
    return value || 'sell';
  }

  private async findExistingForListing(options: {
    propertyId: string;
    userId?: Types.ObjectId | null;
    phoneNumber?: string;
  }) {
    const propertyObjectId = new Types.ObjectId(options.propertyId);
    const or: Record<string, unknown>[] = [];

    if (options.userId) {
      or.push({ userId: options.userId, 'propertyInfo.id': propertyObjectId });
    }

    const phone = String(options.phoneNumber || '').trim();
    if (phone) {
      or.push({
        phoneNumber: phone,
        'propertyInfo.id': propertyObjectId,
      });
    }

    if (!or.length) return null;

    return this.clientQueryModel
      .findOne({ $or: or })
      .sort({ createdOn: -1 })
      .exec();
  }

  async getStatusForListing(
    propertyId: string,
    account?: { accountId: string; type: AccountType } | null,
  ) {
    if (!Types.ObjectId.isValid(propertyId)) {
      throw new BadRequestException('Invalid property id');
    }

    if (!account || account.type !== 'user') {
      return { alreadySubmitted: false, query: null };
    }
    if (!Types.ObjectId.isValid(account.accountId)) {
      return { alreadySubmitted: false, query: null };
    }

    const existing = await this.findExistingForListing({
      propertyId,
      userId: new Types.ObjectId(account.accountId),
    });

    if (!existing) {
      return { alreadySubmitted: false, query: null };
    }

    return {
      alreadySubmitted: true,
      query: this.toSafe(existing),
    };
  }

  async create(
    dto: CreateClientQueryDto,
    account?: { accountId: string; type: AccountType } | null,
  ) {
    if (account && account.type !== 'user') {
      throw new ForbiddenException('Only user accounts can send agency queries');
    }
    if (!dto.termsAndCondition) {
      throw new BadRequestException('termsAndCondition must be accepted');
    }
    if (!Types.ObjectId.isValid(dto.propertyInfo?.id)) {
      throw new BadRequestException('Invalid propertyInfo.id');
    }

    const agencyId = String(dto.agencyInfo.id);
    await this.assertAgencyExists(agencyId);

    const agencyName =
      String(dto.agencyInfo.name || '').trim() ||
      String(dto.agencyInfo.ownerName || '').trim() ||
      'Agency';
    const ownerName = String(dto.agencyInfo.ownerName || '').trim();
    const purpose = this.normalizePurpose(dto.propertyInfo.purpose);
    const propertyId = String(dto.propertyInfo.id);
    const phoneNumber = dto.phoneNumber.trim();
    const userId =
      account?.type === 'user' && Types.ObjectId.isValid(account.accountId)
        ? new Types.ObjectId(account.accountId)
        : null;

    const existing = await this.findExistingForListing({
      propertyId,
      userId,
      phoneNumber,
    });
    if (existing) {
      throw new ConflictException({
        message:
          'You already submitted a query for this listing. The agency will respond shortly.',
        data: { alreadySubmitted: true, query: this.toSafe(existing) },
      });
    }

    const created = await this.clientQueryModel.create({
      createdOn: new Date(),
      fullName: dto.fullName.trim(),
      phoneNumber,
      emailAddress: String(dto.emailAddress || '')
        .trim()
        .toLowerCase(),
      message: String(dto.message || '').trim(),
      bestTimeToCall: String(dto.bestTimeToCall || '').trim(),
      termsAndCondition: true,
      userId,
      agencyId: new Types.ObjectId(agencyId),
      agencyName,
      agencyInfo: {
        id: new Types.ObjectId(agencyId),
        name: agencyName,
        ownerName,
      },
      propertyInfo: {
        id: new Types.ObjectId(propertyId),
        title: String(dto.propertyInfo.title || '').trim() || 'Listing',
        purpose,
      },
    });

    return this.toSafe(created);
  }

  async listForAgency(accountId: string, type: AccountType) {
    if (type !== 'agency') {
      throw new ForbiddenException(
        'Only agency accounts can list client queries',
      );
    }
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const rows = await this.clientQueryModel
      .find({ agencyId: new Types.ObjectId(accountId) })
      .sort({ createdOn: -1 })
      .exec();

    return rows.map((row) => this.toSafe(row));
  }
}
