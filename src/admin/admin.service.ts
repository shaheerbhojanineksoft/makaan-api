import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DB_CONNECTION } from '../common/account-type';
import { AdminUser, AdminUserDocument } from './schemas/admin-user.schema';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(AdminUser.name, DB_CONNECTION.admin)
    private readonly adminUserModel: Model<AdminUserDocument>,
  ) {}

  async getDetails() {
    const admin = await this.adminUserModel
      .findOne()
      .sort({ createdOn: 1 })
      .exec();

    if (!admin) {
      throw new NotFoundException('Admin details not found');
    }

    const location = String(admin.location || '').trim();

    return {
      _id: admin._id,
      name: String(admin.name || '').trim(),
      email: String(admin.email || '').trim(),
      phone: String(admin.phone || '').trim(),
      location,
      address: location,
      businessOpensAt: String(admin.businessOpensAt || '').trim(),
      businessCloseAt: String(admin.businessCloseAt || '').trim(),
      modifiedOn: admin.modifiedOn,
    };
  }
}
