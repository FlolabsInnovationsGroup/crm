export type CampaignAudienceSource = 'crmView' | 'csv' | 'listmonk';

// One entry of audiences.json: how a Listmonk list was made in the CRM.
export type CampaignAudienceMapping = {
  listId: number;
  source: Exclude<CampaignAudienceSource, 'listmonk'>;
  viewId: string | null;
  viewName: string | null;
  createdAt: string;
  lastSyncedAt: string | null;
};
