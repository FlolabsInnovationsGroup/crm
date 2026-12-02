// Mirrors CAMPAIGN_AUDIENCE_LIMITS on the server, which enforces them.
export const CAMPAIGN_AUDIENCE_CSV_LIMITS = {
  maxRows: 50_000,
  maxBytes: 10 * 1024 * 1024,
  invalidRowSampleSize: 20,
} as const;
