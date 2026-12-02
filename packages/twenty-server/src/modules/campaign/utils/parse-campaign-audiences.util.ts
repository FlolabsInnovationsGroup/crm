import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { CAMPAIGN_AUDIENCES_FILE_NAME } from 'src/modules/campaign/constants/campaign-audiences-file-name.constant';
import { type CampaignAudienceMapping } from 'src/modules/campaign/types/campaign-audience-mapping.type';

const toNullableString = (value: unknown): string | null =>
  isNonEmptyString(value) ? value : null;

const toMappings = (parsed: unknown[]): CampaignAudienceMapping[] =>
  parsed.flatMap((item) =>
    isPlainObject(item) &&
    isNumber(item.listId) &&
    Number.isInteger(item.listId) &&
    item.listId > 0 &&
    (item.source === 'crmView' || item.source === 'csv') &&
    isNonEmptyString(item.createdAt)
      ? [
          {
            listId: item.listId,
            source: item.source,
            viewId: toNullableString(item.viewId),
            viewName: toNullableString(item.viewName),
            createdAt: item.createdAt,
            lastSyncedAt: toNullableString(item.lastSyncedAt),
          },
        ]
      : [],
  );

// Throws on a file that is not a JSON array, so a write never replaces it with an empty list.
export const parseCampaignAudiencesStrict = (
  content: string | null,
): CampaignAudienceMapping[] => {
  if (content === null) {
    return [];
  }

  const parsed: unknown = JSON.parse(content);

  if (!Array.isArray(parsed)) {
    throw new Error(`${CAMPAIGN_AUDIENCES_FILE_NAME} is not a JSON array`);
  }

  return toMappings(parsed);
};
