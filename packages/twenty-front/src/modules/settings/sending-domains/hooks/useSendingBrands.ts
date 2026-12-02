import { useQuery } from '@apollo/client/react';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { GET_SENDING_BRANDS } from '@/settings/sending-domains/graphql/queries/getSendingBrands';
import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';

export const useSendingBrands = () => {
  const apolloCoreClient = useApolloCoreClient();

  const { data, loading, error, refetch } = useQuery<{
    getSendingBrands: SendingBrand[];
  }>(GET_SENDING_BRANDS, {
    client: apolloCoreClient,
    fetchPolicy: 'network-only',
    notifyOnNetworkStatusChange: true,
  });

  return {
    sendingBrands: data?.getSendingBrands,
    loading,
    error,
    refetch,
  };
};
