import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { emailSchema } from 'twenty-shared/utils';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { SENDING_BRAND_LIMITS } from 'src/modules/sending-domain/constants/sending-brand-limits.constant';
import { type SendingBrandSettings } from 'src/modules/sending-domain/types/sending-brand.type';
import { type SendingSender } from 'src/modules/sending-domain/types/sending-sender.type';
import { normalizeSendingDomain } from 'src/modules/sending-domain/utils/normalize-sending-domain.util';

type SendingBrandInput = {
  domain: string;
  name: string;
  footer: string;
  defaultSenderEmail?: string | null;
  defaultReplyTo?: string | null;
};

const CONTROL_CHARACTER_PATTERN = /[\p{Cc}\p{Zl}\p{Zp}]/u;
// The footer keeps its line breaks; every other control character is refused.
const FOOTER_CONTROL_CHARACTER_PATTERN = /[^\P{Cc}\n]|[\p{Zl}\p{Zp}]/u;

const toOptionalEmail = (value: string | null | undefined): string | null => {
  const email = value?.trim().toLowerCase();

  return isNonEmptyString(email) ? email : null;
};

export const validateSendingBrand = (
  input: SendingBrandInput,
  { domains, senders }: { domains: string[]; senders: SendingSender[] },
): SendingBrandSettings => {
  const domain = normalizeSendingDomain(input.domain);

  if (domain === null || !domains.includes(domain)) {
    throw new UserInputError('Brand domain is not a sending domain', {
      userFriendlyMessage: msg`Add ${input.domain} as a sending domain first.`,
    });
  }

  const name = input.name.trim();

  if (
    !isNonEmptyString(name) ||
    name.length > SENDING_BRAND_LIMITS.nameMaximumLength ||
    CONTROL_CHARACTER_PATTERN.test(name)
  ) {
    throw new UserInputError('Invalid brand name', {
      userFriendlyMessage: msg`Enter a brand name of up to ${SENDING_BRAND_LIMITS.nameMaximumLength} characters on one line.`,
    });
  }

  const footer = input.footer.replace(/\r\n?/g, '\n').trim();

  if (
    !isNonEmptyString(footer) ||
    footer.length > SENDING_BRAND_LIMITS.footerMaximumLength ||
    FOOTER_CONTROL_CHARACTER_PATTERN.test(footer)
  ) {
    throw new UserInputError('Invalid brand footer', {
      userFriendlyMessage: msg`Enter footer text of up to ${SENDING_BRAND_LIMITS.footerMaximumLength} characters.`,
    });
  }

  const defaultSenderEmail = toOptionalEmail(input.defaultSenderEmail);

  if (
    defaultSenderEmail !== null &&
    (defaultSenderEmail.split('@')[1] !== domain ||
      !senders.some((sender) => sender.email === defaultSenderEmail))
  ) {
    throw new UserInputError('Default sender is not a saved sender', {
      userFriendlyMessage: msg`Pick a saved sender on ${domain} as the default sender.`,
    });
  }

  const defaultReplyTo = toOptionalEmail(input.defaultReplyTo);

  if (
    defaultReplyTo !== null &&
    !emailSchema.safeParse(defaultReplyTo).success
  ) {
    throw new UserInputError('Invalid default reply-to address', {
      userFriendlyMessage: msg`Enter a valid default reply-to address.`,
    });
  }

  return { domain, name, footer, defaultSenderEmail, defaultReplyTo };
};
