import { isDefined } from 'twenty-shared/utils';

import { getDomainFromEmailAddress } from '@/campaigns/utils/getDomainFromEmailAddress';
import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import {
  type SendingDomain,
  type SendingSender,
} from '@/settings/sending-domains/types/SendingDomain';
import { type SendingDomainSetupProgress } from '@/settings/sending-domains/types/SendingDomainSetupProgress';

export const getSendingDomainSetupProgress = ({
  sendingDomain,
  senders,
  brand,
}: {
  sendingDomain: SendingDomain;
  senders: SendingSender[];
  brand: SendingBrand | null;
}): SendingDomainSetupProgress => {
  const domain = sendingDomain.domain.toLowerCase();

  return {
    isDnsVerified: sendingDomain.status === 'verified',
    hasSender: senders.some(
      (sender) => getDomainFromEmailAddress(sender.email) === domain,
    ),
    hasBrand: isDefined(brand),
  };
};
