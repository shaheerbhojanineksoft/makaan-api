import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { AccountType, DB_CONNECTION } from '../common/account-type';

@Injectable()
export class DashboardService {
  constructor(
    @InjectConnection(DB_CONNECTION.agency)
    private readonly agencyConnection: Connection,
  ) {}

  private assertAgency(type: AccountType, accountId: string) {
    if (type !== 'agency') {
      throw new ForbiddenException('Only agency accounts can view this dashboard');
    }
    if (!Types.ObjectId.isValid(accountId)) {
      throw new ForbiddenException('Invalid agency account');
    }
  }

  private agencyDb() {
    return this.agencyConnection.getClient().db('makaan_agency');
  }

  private async countOwned(
    collection: string,
    agencyId: Types.ObjectId,
    extra: Record<string, unknown> = {},
  ) {
    return this.agencyDb()
      .collection(collection)
      .countDocuments({ agencyId, ...extra });
  }

  async getCounts(accountId: string, type: AccountType) {
    this.assertAgency(type, accountId);
    const agencyId = new Types.ObjectId(accountId);

    const [
      activeListings,
      listings,
      recommendations,
      publishedRecommendations,
      reels,
      activeReels,
      clientQueries,
      deals,
    ] = await Promise.all([
      this.countOwned('properties', agencyId, { status: true }),
      this.countOwned('properties', agencyId),
      this.countOwned('recommendations', agencyId),
      this.countOwned('recommendations', agencyId, { status: 'published' }),
      this.countOwned('reels', agencyId),
      this.countOwned('reels', agencyId, { status: true }),
      this.countOwned('client_queries', agencyId),
      this.countOwned('deals', agencyId),
    ]);

    return {
      activeListings,
      listings,
      recommendations,
      publishedRecommendations,
      reels,
      activeReels,
      clientQueries,
      deals,
    };
  }
}
