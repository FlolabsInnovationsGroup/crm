import { isDefined } from 'twenty-shared/utils';

import {
  type CampaignAudienceDetails,
  type CampaignAudienceSyncStatus,
} from '@/campaigns/types/CampaignAudienceDetails';

const ACTIVE_SYNC_STATUSES: CampaignAudienceSyncStatus[] = [
  'queued',
  'collecting',
  'importing',
];

export const isCampaignAudienceSyncing = ({
  sync,
}: Pick<CampaignAudienceDetails, 'sync'>): boolean =>
  isDefined(sync) && ACTIVE_SYNC_STATUSES.includes(sync.status);
