import { useQuery } from '@apollo/client/react';
import { useEffect } from 'react';

import { GET_CAMPAIGN_AUDIENCES } from '@/campaigns/graphql/queries/getCampaignAudiences';
import { type CampaignAudienceDetails } from '@/campaigns/types/CampaignAudienceDetails';
import { isCampaignAudienceSyncing } from '@/campaigns/utils/isCampaignAudienceSyncing';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';

const CAMPAIGN_AUDIENCES_POLL_INTERVAL_MS = 3_000;

export const useCampaignAudiences = () => {
  const apolloCoreClient = useApolloCoreClient();

  const { data, error, refetch, startPolling, stopPolling } = useQuery<{
    getCampaignAudiences: CampaignAudienceDetails[];
  }>(GET_CAMPAIGN_AUDIENCES, {
    client: apolloCoreClient,
    fetchPolicy: 'cache-and-network',
  });

  const audiences = data?.getCampaignAudiences;
  const isSyncing = (audiences ?? []).some(isCampaignAudienceSyncing);

  // Polls only while an audience fills in the background.
  useEffect(() => {
    if (!isSyncing) {
      return;
    }

    startPolling(CAMPAIGN_AUDIENCES_POLL_INTERVAL_MS);

    return stopPolling;
  }, [isSyncing, startPolling, stopPolling]);

  return { audiences, error, refetch };
};
