import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { CurrentAccountPayload } from '../auth/current-account.decorator';
import { DB_CONNECTION } from '../common/account-type';
import { AccountsService } from '../users/accounts.service';
import { CreateContactRequestDto } from './dto/create-contact-request.dto';
import {
  SupportRequestFromUser,
  type SupportRequestFromUserDocument,
} from './schemas/support-request-from-user.schema';

const CONTACT_COOLDOWN_MS = 48 * 60 * 60 * 1000;

@Injectable()
export class ContactService {
  constructor(
    @InjectModel(SupportRequestFromUser.name, DB_CONNECTION.admin)
    private readonly contactModel: Model<SupportRequestFromUserDocument>,
    private readonly accountsService: AccountsService,
  ) {}

  private toSafe(doc: SupportRequestFromUserDocument) {
    const raw = doc.toObject({ virtuals: false }) as SupportRequestFromUser & {
      _id: Types.ObjectId;
    };
    return {
      _id: String(raw._id),
      name: raw.name,
      email: raw.email,
      phone: raw.phone,
      reason: raw.reason,
      message: raw.message,
      status: raw.status,
      createdOn: raw.createdOn?.toISOString?.() || raw.createdOn,
      modifiedOn: raw.modifiedOn?.toISOString?.() || raw.modifiedOn,
    };
  }

  private cooldownPayload(lastTicketRaise: Date | null | undefined) {
    const last = lastTicketRaise ? new Date(lastTicketRaise) : null;
    const lastMs = last && !Number.isNaN(last.getTime()) ? last.getTime() : null;
    const remainingMs =
      lastMs == null
        ? 0
        : Math.max(0, lastMs + CONTACT_COOLDOWN_MS - Date.now());

    return {
      lastTicketRaise: lastMs == null ? null : new Date(lastMs).toISOString(),
      canSubmit: remainingMs <= 0,
      remainingMs,
      cooldownHours: 48,
    };
  }

  async getCooldown(account: CurrentAccountPayload) {
    if (account.type !== 'user') {
      throw new ForbiddenException('Only user accounts can check contact cooldown');
    }
    const user = await this.accountsService.findUserById(account.accountId);
    if (!user) throw new NotFoundException('User not found');
    return this.cooldownPayload(user.lastTicketRaise);
  }

  async create(
    dto: CreateContactRequestDto,
    account?: CurrentAccountPayload | null,
  ) {
    const now = new Date();
    let linkedUserId: string | null = null;

    if (account?.type === 'user' && account.accountId) {
      linkedUserId = account.accountId;
    }

    const user =
      linkedUserId
        ? await this.accountsService.findUserById(linkedUserId)
        : await this.accountsService.findUserByEmail(dto.email);

    if (user) {
      linkedUserId = String(user._id);
      const cooldown = this.cooldownPayload(user.lastTicketRaise);
      if (!cooldown.canSubmit) {
        throw new ForbiddenException({
          message:
            'You already submitted a support request. Please wait before sending another.',
          ...cooldown,
        });
      }
    }

    const created = await this.contactModel.create({
      name: dto.name.trim(),
      email: dto.email.trim().toLowerCase(),
      phone: dto.phone.trim(),
      reason: dto.reason.trim(),
      message: dto.message.trim(),
      status: 'pending',
      createdOn: now,
      modifiedOn: now,
    });

    if (linkedUserId) {
      const linked = await this.accountsService.findUserById(linkedUserId);
      if (linked) {
        linked.lastTicketRaise = now;
        linked.modifiedOn = now;
        await linked.save();
      }
    }

    return {
      ...this.toSafe(created),
      lastTicketRaise: now.toISOString(),
      cooldownHours: 48,
    };
  }
}
