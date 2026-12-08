import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DB_CONNECTION } from '../common/account-type';
import { Property, PropertyDocument } from '../properties/schemas/property.schema';
import {
  AgencyAccount,
  AgencyAccountDocument,
} from '../users/schemas/agency.schema';

@Injectable()
export class AgenciesService {
  constructor(
    @InjectModel(AgencyAccount.name, DB_CONNECTION.agency)
    private readonly agencyModel: Model<AgencyAccountDocument>,
    @InjectModel(Property.name, DB_CONNECTION.agency)
    private readonly propertyModel: Model<PropertyDocument>,
  ) {}

  private async listingCountsByAgency(agencyIds: Types.ObjectId[]) {
    if (!agencyIds.length) return new Map<string, number>();

    const rows = await this.propertyModel
      .aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { agencyId: { $in: agencyIds } } },
        { $group: { _id: '$agencyId', count: { $sum: 1 } } },
      ])
      .exec();

    return new Map(rows.map((row) => [String(row._id), row.count]));
  }

  private toPublic(
    doc: AgencyAccountDocument,
    activeListings = 0,
  ) {
    const row = doc.toObject({ virtuals: false }) as Record<string, unknown>;
    const id = String(row._id || '');
    const avatar = String(row.profilePicture || '').trim();
    const createdOn = row.createdOn ? new Date(row.createdOn as Date) : null;
    const memberSince = createdOn && !Number.isNaN(createdOn.getTime())
      ? createdOn.getFullYear()
      : '';

    return {
      _id: id,
      id,
      name: String(row.name || '').trim() || 'Agent',
      agency: String(row.agency || '').trim() || 'Agency',
      city: String(row.city || '').trim(),
      phone: String(row.phone || '').trim(),
      whatsapp: String(row.whatsapp || '').trim(),
      email: String(row.email || '').trim(),
      avatar,
      profilePicture: avatar,
      coverImage: String(row.coverImage || '').trim(),
      bio: String(row.bio || '').trim(),
      officeAddress: String(row.officeAddress || '').trim(),
      licenseNumber: String(row.licenseNumber || '').trim(),
      responseTime: String(row.responseTime || '').trim(),
      experienceYears: Number(row.experienceYears) || 0,
      teamSize: Number(row.teamSize) || 0,
      specializations: Array.isArray(row.specializations)
        ? (row.specializations as string[])
        : [],
      areasServed: Array.isArray(row.areasServed)
        ? (row.areasServed as string[])
        : [],
      services: Array.isArray(row.services) ? (row.services as string[]) : [],
      languages: Array.isArray(row.languages)
        ? (row.languages as string[])
        : [],
      verified: Boolean(row.isProfileCompleted),
      isProfileCompleted: Boolean(row.isProfileCompleted),
      isFeatured: Boolean(row.isFeatured),
      starPartner: Boolean(row.isFeatured),
      isActive: row.isActive !== false,
      activeListings,
      memberSince,
      createdOn: createdOn ? createdOn.toISOString() : null,
      modifiedOn: row.modifiedOn
        ? new Date(row.modifiedOn as Date).toISOString()
        : null,
      rating: Number(row.rating) || 0,
      reviews: Number(row.reviews) || 0,
    };
  }

  async listFeatured(limit = 8) {
    const safeLimit = Math.min(Math.max(Number(limit) || 8, 1), 48);
    const rows = await this.agencyModel
      .find({ isFeatured: true, isActive: { $ne: false } })
      .sort({ modifiedOn: -1 })
      .limit(safeLimit)
      .exec();

    const ids = rows
      .map((row) => row._id)
      .filter((id): id is Types.ObjectId => Boolean(id));
    const counts = await this.listingCountsByAgency(ids);

    return rows.map((row) =>
      this.toPublic(row, counts.get(String(row._id)) || 0),
    );
  }

  async getById(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Agency not found');
    }

    const objectId = new Types.ObjectId(id);
    const row = await this.agencyModel
      .findOne({ _id: objectId, isActive: { $ne: false } })
      .exec();

    if (!row) {
      throw new NotFoundException('Agency not found');
    }

    const counts = await this.listingCountsByAgency([objectId]);
    return this.toPublic(row, counts.get(id) || 0);
  }
}
