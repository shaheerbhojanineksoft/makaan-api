import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DB_CONNECTION } from '../common/account-type';
import {
  LawyerAccount,
  LawyerAccountDocument,
} from '../users/schemas/lawyer.schema';

@Injectable()
export class LawyersService {
  constructor(
    @InjectModel(LawyerAccount.name, DB_CONNECTION.lawyer)
    private readonly lawyerModel: Model<LawyerAccountDocument>,
  ) {}

  private toPublic(doc: LawyerAccountDocument) {
    const row = doc.toObject({ virtuals: false }) as Record<string, unknown>;
    const id = String(row._id || '');

    return {
      _id: id,
      id,
      name: String(row.fullname || '').trim() || 'Lawyer',
      email: String(row.email || '').trim(),
      city: String(row.location || '').trim(),
      location: String(row.location || '').trim(),
      specialty: String(row.SpecialistIn || '').trim(),
      bio: String(row.Bio || '').trim(),
      phone: String(row.phonenumber || '').trim(),
      whatsapp: String(row.whatsappNumber || '').trim(),
      avatar: String(row.profilePicture || '').trim(),
      profilePicture: String(row.profilePicture || '').trim(),
      registered: Boolean(row.registered),
      isProfileCompleted: Boolean(row.isProfileCompleted),
    };
  }

  async listAll() {
    const rows = await this.lawyerModel
      .find()
      .sort({ createdOn: -1 })
      .exec();

    return rows.map((row) => this.toPublic(row));
  }
}
