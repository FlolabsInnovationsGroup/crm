// Shared with dkim-manager in packages/twenty-utils/flolabs/mail.
export const SENDING_DOMAIN_FILES = {
  requestedDomains: 'domains.txt',
  serverConfig: 'server.json',
  dkimRecordSuffix: '.dkim',
  // Read by the CRM only; dkim-manager ignores them.
  senders: 'senders.json',
  brands: 'brands.json',
} as const;
