import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AccountType, DB_CONNECTION } from '../common/account-type';
import { CreateDealDto } from './dto/create-deal.dto';
import { Deal, type DealDocument } from './schemas/deal.schema';

@Injectable()
export class DealsService {
  constructor(
    @InjectModel(Deal.name, DB_CONNECTION.agency)
    private readonly dealModel: Model<DealDocument>,
  ) {}

  private assertAgency(type: AccountType) {
    if (type !== 'agency') {
      throw new ForbiddenException('Only agency accounts can manage deals');
    }
  }

  private expenseTotal(expenses: { value?: number }[]) {
    return (Array.isArray(expenses) ? expenses : []).reduce(
      (sum, item) => sum + (Number(item.value) || 0),
      0,
    );
  }

  private toSafe(doc: DealDocument) {
    const raw = doc.toObject({ virtuals: false }) as Deal & {
      _id: Types.ObjectId;
    };
    const dealDate = raw.dealDate
      ? new Date(raw.dealDate).toISOString().slice(0, 10)
      : '';
    const createdOn = raw.createdOn?.toISOString?.() || raw.createdOn;
    const modifiedOn = raw.modifiedOn?.toISOString?.() || raw.modifiedOn;
    const brokers = Array.isArray(raw.brokers)
      ? raw.brokers.map((item) => ({
          name: item.name,
          commission: Number(item.commission) || 0,
        }))
      : [];
    const expenses = Array.isArray(raw.expenses)
      ? raw.expenses.map((item) => ({
          key: item.key,
          value: Number(item.value) || 0,
        }))
      : [];

    return {
      _id: String(raw._id),
      id: String(raw._id),
      agencyId: String(raw.agencyId),
      dealType: raw.dealType,
      dealDate,
      client1Name: raw.client1Name,
      client2Name: raw.client2Name || '',
      dealOn: raw.dealOn,
      brokerageAmount: Number(raw.brokerageAmount) || 0,
      dealAmount: Number(raw.dealAmount) || 0,
      brokers,
      expenses,
      expenseTotal: this.expenseTotal(expenses),
      createdOn,
      modifiedOn,
      createdAt: createdOn,
      updatedAt: modifiedOn,
    };
  }

  private async findOwnedOrThrow(accountId: string, dealId: string) {
    if (!Types.ObjectId.isValid(dealId)) {
      throw new NotFoundException('Deal not found');
    }

    const row = await this.dealModel
      .findOne({
        _id: new Types.ObjectId(dealId),
        agencyId: new Types.ObjectId(accountId),
      })
      .exec();

    if (!row) throw new NotFoundException('Deal not found');
    return row;
  }

  async create(accountId: string, type: AccountType, dto: CreateDealDto) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const now = new Date();
    const brokers = (dto.brokers || [])
      .map((item) => ({
        name: String(item.name || '').trim(),
        commission: Number(item.commission) || 0,
      }))
      .filter((item) => item.name);

    const expenses = (dto.expenses || [])
      .map((item) => ({
        key: String(item.key || '').trim(),
        value: Number(item.value) || 0,
      }))
      .filter((item) => item.key);

    const brokerageAmount = Number(dto.brokerageAmount) || 0;
    const brokersTotal = brokers.reduce(
      (sum, item) => sum + (Number(item.commission) || 0),
      0,
    );
    const expensesTotal = expenses.reduce(
      (sum, item) => sum + (Number(item.value) || 0),
      0,
    );
    const allocated = brokersTotal + expensesTotal;
    if (allocated !== brokerageAmount) {
      throw new BadRequestException(
        allocated < brokerageAmount
          ? `Brokerage is not fully divided. Remaining ${brokerageAmount - allocated} must be split across broker commissions and/or expenses.`
          : `Broker commissions + expenses (${allocated}) exceed brokerage (${brokerageAmount}).`,
      );
    }

    const created = await this.dealModel.create({
      agencyId: new Types.ObjectId(accountId),
      dealType: dto.dealType === 'rental' ? 'rental' : 'buy',
      dealDate: new Date(dto.dealDate),
      client1Name: dto.client1Name.trim(),
      client2Name: String(dto.client2Name || '').trim(),
      dealOn: dto.dealOn.trim(),
      brokerageAmount,
      dealAmount: Number(dto.dealAmount) || 0,
      brokers,
      expenses,
      createdOn: now,
      modifiedOn: now,
    });

    return this.toSafe(created);
  }

  async listMine(accountId: string, type: AccountType) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const rows = await this.dealModel
      .find({ agencyId: new Types.ObjectId(accountId) })
      .sort({ dealDate: -1, createdOn: -1 })
      .exec();

    const items = rows.map((row) => this.toSafe(row));
    const summary = items.reduce(
      (acc, deal) => {
        acc.dealsCount += 1;
        acc.dealAmountTotal += Number(deal.dealAmount) || 0;
        acc.brokerageTotal += Number(deal.brokerageAmount) || 0;
        acc.expenseTotal += Number(deal.expenseTotal) || 0;
        return acc;
      },
      {
        dealsCount: 0,
        dealAmountTotal: 0,
        brokerageTotal: 0,
        expenseTotal: 0,
      },
    );

    return { items, summary };
  }

  async remove(accountId: string, type: AccountType, dealId: string) {
    this.assertAgency(type);
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }

    const row = await this.findOwnedOrThrow(accountId, dealId);
    await row.deleteOne();
    return { deleted: true, _id: dealId };
  }
}
