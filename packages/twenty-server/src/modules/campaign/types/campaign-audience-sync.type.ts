export type CampaignAudienceSyncStatus =
  | 'queued'
  | 'collecting'
  | 'importing'
  | 'finished'
  | 'failed';

// The front turns these into translated messages.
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
  // Untranslated detail, such as the last line of Listmonk's import log.
  errorDetail: string | null;
  // Rows read from the view or the file.
  matchedCount: number;
  // Valid, deduplicated addresses sent to Listmonk.
  queuedCount: number;
  skippedCount: number;
  importedCount: number;
  updatedAt: string;
};

export type CampaignAudienceMember = {
  email: string;
  name: string;
};
