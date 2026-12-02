import { type CampaignAudienceMember } from 'src/modules/campaign/types/campaign-audience-sync.type';

// Listmonk matches import headers exactly, so they stay lowercase.
export const CAMPAIGN_AUDIENCE_CSV_HEADER = 'email,name\n';

const escapeCsvValue = (value: string): string =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export const formatCampaignAudienceCsvLine = ({
  email,
  name,
}: CampaignAudienceMember): string =>
  `${escapeCsvValue(email)},${escapeCsvValue(name)}\n`;
