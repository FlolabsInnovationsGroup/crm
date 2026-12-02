import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';

import { type SendingBrand } from 'src/modules/sending-domain/types/sending-brand.type';

const toBrands = (parsed: unknown[]): SendingBrand[] =>
  parsed.flatMap((item) =>
    isPlainObject(item) &&
    isNonEmptyString(item.domain) &&
    isNonEmptyString(item.name) &&
    isNonEmptyString(item.footer)
      ? [
          {
            domain: item.domain.toLowerCase(),
            name: item.name,
            footer: item.footer,
            defaultSenderEmail: isNonEmptyString(item.defaultSenderEmail)
              ? item.defaultSenderEmail.toLowerCase()
              : null,
            defaultReplyTo: isNonEmptyString(item.defaultReplyTo)
              ? item.defaultReplyTo.toLowerCase()
              : null,
            listmonkTemplateId:
              isNumber(item.listmonkTemplateId) &&
              Number.isInteger(item.listmonkTemplateId) &&
              item.listmonkTemplateId > 0
                ? item.listmonkTemplateId
                : null,
          },
        ]
      : [],
  );

// Throws on a file that is not a JSON array, so a write never replaces it with an empty list.
export const parseSendingBrandsStrict = (
  content: string | null,
): SendingBrand[] => {
  if (content === null) {
    return [];
  }

  const parsed: unknown = JSON.parse(content);

  if (!Array.isArray(parsed)) {
    throw new Error('brands.json is not a JSON array');
  }

  return toBrands(parsed);
};

export const parseSendingBrands = (content: string): SendingBrand[] => {
  try {
    const parsed: unknown = JSON.parse(content);

    return Array.isArray(parsed) ? toBrands(parsed) : [];
  } catch {
    return [];
  }
};
