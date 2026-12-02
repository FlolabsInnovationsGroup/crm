import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';

export const getBrandLabel = (
  domain: string,
  brands: Pick<SendingBrand, 'domain' | 'name'>[],
): string => brands.find((brand) => brand.domain === domain)?.name ?? domain;
