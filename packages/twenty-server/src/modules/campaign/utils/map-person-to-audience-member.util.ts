import { isString } from '@sniptt/guards';
import { type ObjectRecord } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

import { type CampaignAudienceMember } from 'src/modules/campaign/types/campaign-audience-sync.type';
import { normalizeCampaignAudienceMember } from 'src/modules/campaign/utils/normalize-campaign-audience-member.util';

const readSubField = (value: unknown, subFieldName: string): string => {
  if (!isPlainObject(value)) {
    return '';
  }

  const subFieldValue = value[subFieldName];

  return isString(subFieldValue) ? subFieldValue : '';
};

// Only the primary email counts; additional emails are never added.
export const mapPersonToAudienceMember = (
  person: ObjectRecord,
): CampaignAudienceMember | null =>
  normalizeCampaignAudienceMember({
    email: readSubField(person.emails, 'primaryEmail'),
    name: `${readSubField(person.name, 'firstName')} ${readSubField(person.name, 'lastName')}`,
  });
