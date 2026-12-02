import { Injectable } from '@nestjs/common';

import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';
import { CampaignAudienceSyncException } from 'src/modules/campaign/exceptions/campaign-audience-sync.exception';
import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { type ListmonkSubscriberPage } from 'src/modules/campaign/types/listmonk-subscriber.type';
import { isListmonkSubscriberOptedOut } from 'src/modules/campaign/utils/is-listmonk-subscriber-opted-out.util';

// Reads every subscriber because the API user has no subscribers:sql_query, and
// Listmonk's subscription_status filter only works together with list_id, which
// still misses blocklisted people who are on no list.
@Injectable()
export class ListmonkOptOutService {
  constructor(private readonly listmonkClientService: ListmonkClientService) {}

  async listOptedOutEmails(): Promise<Set<string>> {
    const optedOutEmails = new Set<string>();
    const { subscriberPageSize, subscriberMaxPages } = CAMPAIGN_AUDIENCE_LIMITS;

    for (let page = 1; page <= subscriberMaxPages; page++) {
      const { results, total } =
        await this.listmonkClientService.request<ListmonkSubscriberPage>({
          method: 'GET',
          path: `/api/subscribers?page=${page}&per_page=${subscriberPageSize}&order_by=id&order=asc`,
        });
      const subscribers = results ?? [];

      for (const subscriber of subscribers) {
        if (isListmonkSubscriberOptedOut(subscriber)) {
          optedOutEmails.add(subscriber.email.toLowerCase());
        }
      }

      if (
        subscribers.length < subscriberPageSize ||
        page * subscriberPageSize >= total
      ) {
        return optedOutEmails;
      }
    }

    throw new CampaignAudienceSyncException(
      'unexpected',
      'Too many Listmonk subscribers to check for opt-outs',
    );
  }
}
