import { isNonEmptyString } from '@sniptt/guards';

import { type Campaign } from '@/campaigns/types/Campaign';
import { getDomainFromEmailAddress } from '@/campaigns/utils/getDomainFromEmailAddress';

// An empty domain means every brand.
export const filterCampaignsByDomain = (
  campaigns: Campaign[],
  domain: string,
): Campaign[] =>
  isNonEmptyString(domain)
    ? campaigns.filter(
        (campaign) => getDomainFromEmailAddress(campaign.fromEmail) === domain,
      )
    : campaigns;
