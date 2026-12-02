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
  | 'everyoneOptedOut'
  | 'unexpected';

export type CampaignAudienceSync = {
  status: CampaignAudienceSyncStatus;
  errorCode: CampaignAudienceSyncErrorCode | null;
  // Curated by the server for known codes only; raw errors stay in the server log.
  errorDetail: string | null;
  // Rows read from the view or the file.
  matchedCount: number;
  // Valid, deduplicated, not opted-out addresses sent to Listmonk.
  queuedCount: number;
  // Rows without a valid or unique email.
  skippedCount: number;
  // Blocklisted, or unsubscribed from any Listmonk list.
  optedOutCount: number;
  importedCount: number;
  // The failed fill had created the list, which was removed again.
  listRemoved: boolean;
  updatedAt: string;
};

export type CampaignAudienceMember = {
  email: string;
  name: string;
};
