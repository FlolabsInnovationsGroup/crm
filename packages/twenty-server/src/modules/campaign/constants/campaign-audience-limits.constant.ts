export const CAMPAIGN_AUDIENCE_LIMITS = {
  nameMaxLength: 200,
  csvMaxRows: 50_000,
  csvMaxBytes: 10 * 1024 * 1024,
  crmMaxPeople: 100_000,
  personPageSize: 500,
  importPollIntervalInMilliseconds: 2_000,
  importMaxWaitInMilliseconds: 30 * 60 * 1_000,
  importUploadTimeoutInMilliseconds: 120_000,
} as const;
