import { gql } from '@apollo/client';

export const REMOVE_SENDING_BRAND = gql`
  mutation RemoveSendingBrand($domain: String!) {
    removeSendingBrand(domain: $domain)
  }
`;
