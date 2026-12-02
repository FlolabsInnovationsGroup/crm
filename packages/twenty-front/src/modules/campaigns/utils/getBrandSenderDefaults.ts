import { isDefined } from 'twenty-shared/utils';

import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import { type SendingSender } from '@/settings/sending-domains/types/SendingDomain';

type BrandSenderDefaults = {
  fromName: string;
  // Null keeps the address part already typed.
  fromLocalPart: string | null;
  replyTo: string;
};

export const getBrandSenderDefaults = (
  brand: SendingBrand | null,
  senders: SendingSender[],
): BrandSenderDefaults => {
  const sender = isDefined(brand)
    ? senders.find(({ email }) => email === brand.defaultSenderEmail)
    : undefined;

  return {
    fromName: sender?.name ?? brand?.name ?? '',
    fromLocalPart: isDefined(sender) ? sender.email.split('@')[0] : null,
    replyTo: brand?.defaultReplyTo ?? sender?.replyTo ?? '',
  };
};
