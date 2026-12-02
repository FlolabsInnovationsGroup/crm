export type CampaignAudienceSource = 'crmView' | 'csv' | 'listmonk';

export type CampaignAudienceSyncStatus =
  | 'queued'
  | 'collecting'
  | 'importing'
  | 'finished'
  | 'failed';

export type CampaignAudienceSyncErrorCode =
  | 'importAlreadyRunning'
  | 'importFailed'
  | 'importTimedOut'
  | 'viewUnavailable'
  | 'tooManyPeople'
  | 'noValidEmails'
  | 'unexpected';

export type CampaignAudienceSync = {
  status: CampaignAudienceSyncStatus;
  errorCode: CampaignAudienceSyncErrorCode | null;
  errorDetail: string | null;
  matchedCount: number;
  queuedCount: number;
  skippedCount: number;
  importedCount: number;
  updatedAt: string;
};

export type CampaignAudienceDetails = {
  id: number;
  name: string;
  subscriberCount: number;
  source: CampaignAudienceSource;
  viewId: string | null;
  viewName: string | null;
  lastSyncedAt: string | null;
  sync: CampaignAudienceSync | null;
};

export type CampaignAudienceView = {
  id: string;
  name: string;
};
