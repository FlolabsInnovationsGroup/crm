import { gql } from '@apollo/client';

export const GET_SENDING_BRANDS = gql`
  query GetSendingBrands {
    getSendingBrands {
      domain
      name
      footer
      defaultSenderEmail
      defaultReplyTo
    }
  }
`;
