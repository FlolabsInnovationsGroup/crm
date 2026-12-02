import { isDefined } from 'twenty-shared/utils';

import { type Campaign } from '@/campaigns/types/Campaign';
import { getDomainFromEmailAddress } from '@/campaigns/utils/getDomainFromEmailAddress';

// Includes domains only old campaigns used, so their campaigns stay findable.
export const getCampaignBrandDomains = (
  campaigns: Campaign[],
  fromDomains: string[],
): string[] =>
  [
    ...new Set([
      ...fromDomains,
      ...campaigns
        .map((campaign) => getDomainFromEmailAddress(campaign.fromEmail))
        .filter(isDefined),
    ]),
  ].sort();
