import { type CampaignAudience } from '@/campaigns/types/Campaign';
import { type CampaignAudienceDetails } from '@/campaigns/types/CampaignAudienceDetails';
import { isCampaignAudienceSyncing } from '@/campaigns/utils/isCampaignAudienceSyncing';

// A list still filling would send to part of its people, and a removed one no longer exists.
export const getPickableCampaignAudiences = (
  audiences: CampaignAudienceDetails[],
): CampaignAudience[] =>
  audiences
    .filter(
      (audience) =>
        !isCampaignAudienceSyncing(audience) &&
        audience.sync?.listRemoved !== true,
    )
    .map(({ id, name, subscriberCount }) => ({ id, name, subscriberCount }));
