import {
  type CampaignAudienceDetails,
  type CampaignAudienceSync,
} from '@/campaigns/types/CampaignAudienceDetails';
import { getPickableCampaignAudiences } from '@/campaigns/utils/getPickableCampaignAudiences';

const sync = (
  changes: Partial<CampaignAudienceSync>,
): CampaignAudienceSync => ({
  status: 'finished',
  errorCode: null,
  errorDetail: null,
  matchedCount: 2,
  queuedCount: 2,
  skippedCount: 0,
  optedOutCount: 0,
  importedCount: 2,
  listRemoved: false,
  fileSent: true,
  updatedAt: '2026-12-02T10:00:00.000Z',
  ...changes,
});

const audience = (
  id: number,
  audienceSync: CampaignAudienceSync | null,
): CampaignAudienceDetails => ({
  id,
  name: `Audience ${id}`,
  subscriberCount: 2,
  source: 'crmView',
  viewId: 'view-id',
  viewName: 'Applied',
  lastSyncedAt: null,
  sync: audienceSync,
});

describe('getPickableCampaignAudiences', () => {
  it('leaves out audiences still filling and ones removed after a failed fill', () => {
    expect(
      getPickableCampaignAudiences([
        audience(1, null),
        audience(2, sync({ status: 'finished' })),
        audience(3, sync({ status: 'queued' })),
        audience(4, sync({ status: 'collecting' })),
        audience(5, sync({ status: 'importing' })),
        audience(6, sync({ status: 'failed', listRemoved: true })),
        audience(7, sync({ status: 'failed', listRemoved: false })),
      ]),
    ).toEqual([
      { id: 1, name: 'Audience 1', subscriberCount: 2 },
      { id: 2, name: 'Audience 2', subscriberCount: 2 },
      { id: 7, name: 'Audience 7', subscriberCount: 2 },
    ]);
  });
});
