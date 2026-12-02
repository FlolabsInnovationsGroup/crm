import { isNonEmptyString } from '@sniptt/guards';
import { emailSchema } from 'twenty-shared/utils';

import { type CampaignAudienceMember } from 'src/modules/campaign/types/campaign-audience-sync.type';

// Listmonk lowercases addresses on import, so the lowercase form is also the dedupe key.
export const normalizeCampaignAudienceMember = ({
  email,
  name,
}: {
  email: string | null | undefined;
  name: string | null | undefined;
}): CampaignAudienceMember | null => {
  const normalizedEmail = (email ?? '').trim().toLowerCase();

  if (
    !isNonEmptyString(normalizedEmail) ||
    !emailSchema.safeParse(normalizedEmail).success
  ) {
    return null;
  }

  return {
    email: normalizedEmail,
    name: (name ?? '').replace(/\s+/g, ' ').trim(),
  };
};
