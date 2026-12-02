import { gql } from '@apollo/client';

export const GET_CAMPAIGN_AUDIENCES = gql`
  query GetCampaignAudiences {
    getCampaignAudiences {
      id
      name
      subscriberCount
      source
      viewId
      viewName
      lastSyncedAt
      sync {
        status
        errorCode
        errorDetail
        matchedCount
        queuedCount
        skippedCount
        optedOutCount
        importedCount
        listRemoved
        fileSent
        updatedAt
      }
    }
  }
`;

export const GET_CAMPAIGN_AUDIENCE_VIEWS = gql`
  query GetCampaignAudienceViews {
    getCampaignAudienceViews {
      id
      name
    }
  }
`;
