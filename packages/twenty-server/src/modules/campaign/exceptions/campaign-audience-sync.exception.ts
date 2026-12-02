import { type CampaignAudienceSyncErrorCode } from 'src/modules/campaign/types/campaign-audience-sync.type';

// Raised while an audience fills in the background, where no GraphQL request is left to answer.
export class CampaignAudienceSyncException extends Error {
  constructor(
    readonly code: CampaignAudienceSyncErrorCode,
    readonly detail: string | null = null,
  ) {
    super(detail ?? code);
  }
}
