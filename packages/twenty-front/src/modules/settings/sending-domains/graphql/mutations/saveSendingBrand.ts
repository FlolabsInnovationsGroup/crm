import { gql } from '@apollo/client';

export const SAVE_SENDING_BRAND = gql`
  mutation SaveSendingBrand($input: SaveSendingBrandInput!) {
    saveSendingBrand(input: $input) {
      domain
    }
  }
`;
