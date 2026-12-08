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
import { CreateReelDto } from './dto/create-reel.dto';
import { Reel, type ReelDocument } from './schemas/reel.schema';

@Injectable()
export class ReelsService {
  constructor(
    @InjectModel(Reel.name, DB_CONNECTION.agency)
    private readonly reelModel: Model<ReelDocument>,
    @InjectModel(AgencyAccount.name, DB_CONNECTION.agency)
    private readonly agencyModel: Model<AgencyAccountDocument>,
  ) {}

  private assertAgency(type: AccountType) {
    if (type !== 'agency') {
      throw new ForbiddenException('Only agency accounts can manage reels');
    }
  }

  private toSafe(doc: ReelDocument, options?: { includeVideo?: boolean }) {
    const raw = doc.toObject({ virtuals: false }) as Reel & {
      _id: Types.ObjectId;
    };
    const createdOn = raw.createdOn?.toISOString?.() || raw.createdOn;
    const modifiedOn = raw.modifiedOn?.toISOString?.() || raw.modifiedOn;
    const status = raw.status !== false;
    const includeVideo = options?.includeVideo !== false;

    return {
      _id: String(raw._id),
      id: String(raw._id),
      agencyId: String(raw.agencyId),
      title: raw.title,
      city: raw.city,
      area: raw.area,
      projectType: raw.projectType,
      purpose: raw.purpose,
      caption: raw.caption,
      ...(includeVideo ? { video: raw.video } : {}),
      thumbnail: raw.thumbnail || '',
      durationSec: raw.durationSec,
      status,
      disabled: !status,
      createdOn,
      modifiedOn,
      createdAt: createdOn,
      updatedAt: modifiedOn,
    };
  }

  private async findOwnedOrThrow(accountId: string, reelId: string) {
    if (!Types.ObjectId.isValid(reelId)) {
      throw new NotFoundException('Reel not found');
    }

    const row = await this.reelModel
      .findOne({
        _id: new Types.ObjectId(reelId),
        agencyId: new Types.ObjectId(accountId),
      })
      .exec();

    if (!row) throw new NotFoundException('Reel not found');
    return row;
  }

  async create(accountId: string, type: AccountType, dto: CreateReelDto) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const now = new Date();
    try {
      const created = await this.reelModel.create({
        agencyId: new Types.ObjectId(accountId),
        title: dto.title.trim(),
        city: dto.city,
        area: dto.area.trim(),
        projectType: dto.projectType,
        purpose: dto.purpose,
        caption: dto.caption.trim().slice(0, 100),
        video: dto.video.trim(),
        thumbnail: String(dto.thumbnail || '').trim(),
        durationSec: Number(dto.durationSec),
        status: true,
        createdOn: now,
        modifiedOn: now,
      });
      return this.toSafe(created);
    } catch (err) {
      const message = String((err as Error)?.message || '');
      if (/larger than|BSON|document is too large/i.test(message)) {
        throw new BadRequestException(
          'Video is too large to store. Use a shorter or more compressed clip (under ~10MB).',
        );
      }
      throw err;
    }
  }

  async listMine(accountId: string, type: AccountType) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const rows = await this.reelModel
      .find({ agencyId: new Types.ObjectId(accountId) })
      .select('-video')
      .sort({ modifiedOn: -1 })
      .exec();

    return rows.map((row) => this.toSafe(row, { includeVideo: false }));
  }

  async updateStatus(
    accountId: string,
    type: AccountType,
    reelId: string,
    status: boolean,
  ) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, reelId);
    row.status = Boolean(status);
    row.modifiedOn = new Date();
    await row.save();
    return this.toSafe(row);
  }

  async remove(accountId: string, type: AccountType, reelId: string) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, reelId);
    await row.deleteOne();
    return { deleted: true, _id: reelId };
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

  private usernameFromAgency(agencyName: string, fallbackId: string) {
    const slug = String(agencyName || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '')
      .slice(0, 24);
    return slug || `agency.${fallbackId.slice(-6)}`;
  }

  private toFeedCard(
    doc: ReelDocument,
    agency: AgencyAccountDocument | null,
  ) {
    const base = this.toSafe(doc, { includeVideo: true });
    const agencyName = String(agency?.agency || '').trim() || 'Agency';
    const agentName = String(agency?.name || '').trim() || 'Agent';
    const avatar = String(
      (agency as { profilePicture?: string } | null)?.profilePicture || '',
    ).trim();
    const phone = String(agency?.phone || '').trim();
    const whatsapp = String(agency?.whatsapp || '').trim() || phone;

    return {
      ...base,
      poster: base.thumbnail || '',
      location: [base.city, base.area].filter(Boolean).join(' · '),
      creator: {
        id: base.agencyId,
        name: agencyName,
        username: this.usernameFromAgency(agencyName, base.agencyId),
        avatar,
        agentName,
        phone,
        whatsapp,
        verified: Boolean(agency?.isProfileCompleted),
      },
    };
  }

  /**
   * Public Reels loop feed — only status=true (active) reels.
   */
  async listFeed(limit = 40) {
    const safeLimit = Math.min(Math.max(Number(limit) || 40, 1), 80);

    const rows = await this.reelModel
      .find({ status: true })
      .sort({ createdOn: -1 })
      .limit(safeLimit)
      .exec();

    const agencyIds = [...new Set(rows.map((row) => String(row.agencyId)))];
    const agencies = await this.agenciesByIds(agencyIds);

    const items = rows.map((row) =>
      this.toFeedCard(row, agencies.get(String(row.agencyId)) || null),
    );

    const creatorsMap = new Map<
      string,
      {
        id: string;
        name: string;
        agency: string;
        avatar: string;
        city: string;
        verified: boolean;
      }
    >();

    for (const item of items) {
      if (creatorsMap.has(item.agencyId)) continue;
      const agency = agencies.get(item.agencyId);
      creatorsMap.set(item.agencyId, {
        id: item.agencyId,
        name: item.creator.agentName || item.creator.name,
        agency: item.creator.name,
        avatar: item.creator.avatar,
        city: String(agency?.city || item.city || '').trim(),
        verified: item.creator.verified,
      });
    }

    return {
      count: items.length,
      items,
      creators: [...creatorsMap.values()].slice(0, 12),
    };
  }
}
