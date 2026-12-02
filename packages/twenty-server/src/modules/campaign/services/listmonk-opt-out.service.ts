import { Injectable } from '@nestjs/common';

import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import {
  type ListmonkProfile,
  type ListmonkSubscriberPage,
} from 'src/modules/campaign/types/listmonk-subscriber.type';
import { isListmonkSubscriberOptedOut } from 'src/modules/campaign/utils/is-listmonk-subscriber-opted-out.util';

// Without it Listmonk answers the subscriber read with no rows, which would look like nobody opted out.
const READ_ALL_SUBSCRIBERS_PERMISSION = 'subscribers:get_all';

// Reads every subscriber because the API user has no subscribers:sql_query, and
// Listmonk's subscription_status filter only works together with list_id, which
// still misses blocklisted people who are on no list. Any doubt fails the fill.
@Injectable()
export class ListmonkOptOutService {
  constructor(private readonly listmonkClientService: ListmonkClientService) {}

  async listOptedOutEmails(): Promise<Set<string>> {
    await this.assertCanReadAllSubscribers();

    const optedOutEmails = new Set<string>();
    const { subscriberPageSize, subscriberMaxPages } = CAMPAIGN_AUDIENCE_LIMITS;

    for (let page = 1; page <= subscriberMaxPages; page++) {
      const { results, per_page } =
        await this.listmonkClientService.request<ListmonkSubscriberPage>({
          method: 'GET',
          path: `/api/subscribers?page=${page}&per_page=${subscriberPageSize}&order_by=id&order=asc`,
        });

      // A smaller page size would make a full page look like the last one.
      if (per_page !== subscriberPageSize) {
        throw new CampaignAudienceSyncException(
          'optOutCheckFailed',
          `Listmonk answered per_page=${String(per_page)} instead of ${subscriberPageSize}`,
        );
      }

      const subscribers = results ?? [];

      for (const subscriber of subscribers) {
        if (isListmonkSubscriberOptedOut(subscriber)) {
          optedOutEmails.add(subscriber.email.toLowerCase());
        }
      }

      // Listmonk's total comes from a materialized view that can lag, so only a short page ends the read.
      if (subscribers.length < subscriberPageSize) {
        return optedOutEmails;
      }
    }

    throw new CampaignAudienceSyncException(
      'optOutCheckFailed',
      'Too many Listmonk subscribers to check for opt-outs',
    );
  }

  private async assertCanReadAllSubscribers(): Promise<void> {
    const profile = await this.listmonkClientService.request<ListmonkProfile>({
      method: 'GET',
      path: '/api/profile',
    });

    if (
      !(profile.user_role?.permissions ?? []).includes(
        READ_ALL_SUBSCRIBERS_PERMISSION,
      )
    ) {
      throw new CampaignAudienceSyncException(
        'optOutCheckNotAllowed',
        `The Listmonk API user's role lacks ${READ_ALL_SUBSCRIBERS_PERMISSION}`,
      );
    }
  }
}
