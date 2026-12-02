import { gql } from '@apollo/client';

export const CREATE_CAMPAIGN_AUDIENCE_FROM_VIEW = gql`
  mutation CreateCampaignAudienceFromView(
    $input: CreateCampaignAudienceFromViewInput!
  ) {
    createCampaignAudienceFromView(input: $input) {
      id
    }
  }
`;

export const CREATE_CAMPAIGN_AUDIENCE_FROM_CSV = gql`
  mutation CreateCampaignAudienceFromCsv(
    $input: CreateCampaignAudienceFromCsvInput!
  ) {
    createCampaignAudienceFromCsv(input: $input) {
      id
    }
  }
`;

export const REFRESH_CAMPAIGN_AUDIENCE = gql`
  mutation RefreshCampaignAudience($listId: Int!) {
    refreshCampaignAudience(listId: $listId) {
      id
    }
  }
`;
