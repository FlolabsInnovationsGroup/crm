export const CAMPAIGN_AUDIENCE_LIMITS = {
  nameMaxLength: 200,
  csvMaxRows: 50_000,
  csvMaxBytes: 10 * 1024 * 1024,
  crmMaxPeople: 100_000,
  personPageSize: 500,
  // Listmonk allows any per_page because its paginator has AllowAll set.
  subscriberPageSize: 1_000,
  subscriberMaxPages: 2_000,
  importPollIntervalInMilliseconds: 2_000,
  importMaxWaitInMilliseconds: 30 * 60 * 1_000,
  importUploadTimeoutInMilliseconds: 120_000,
  removedAudienceVisibleInMilliseconds: 60 * 60 * 1_000,
} as const;
