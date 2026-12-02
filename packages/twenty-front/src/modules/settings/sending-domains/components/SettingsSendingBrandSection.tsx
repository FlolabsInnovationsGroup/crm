import { styled } from '@linaria/react';
import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { SENDING_BRAND_FOOTER_MAXIMUM_LENGTH } from '@/settings/sending-domains/constants/SendingBrandFooterMaximumLength';
import { REMOVE_SENDING_BRAND } from '@/settings/sending-domains/graphql/mutations/removeSendingBrand';
import { SAVE_SENDING_BRAND } from '@/settings/sending-domains/graphql/mutations/saveSendingBrand';
import { type SendingSender } from '@/settings/sending-domains/types/SendingDomain';
import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TextArea } from '@/ui/input/components/TextArea';

const StyledForm = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
`;

const StyledRow = styled.div`
  align-items: flex-end;
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: 1fr 1fr;
`;

const StyledButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: flex-end;
`;

type SettingsSendingBrandSectionProps = {
  domain: string;
  brand: SendingBrand | null;
  senders: SendingSender[];
  onChanged: () => void;
};

export const SettingsSendingBrandSection = ({
  domain,
  brand,
  senders,
  onChanged,
}: SettingsSendingBrandSectionProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const apolloCoreClient = useApolloCoreClient();
  const [name, setName] = useState(brand?.name ?? '');
  const [footer, setFooter] = useState(brand?.footer ?? '');
  const domainSenders = senders.filter(
    (sender) => sender.email.split('@')[1] === domain,
  );
  // A default sender removed since the brand was saved starts as None.
  const [defaultSenderEmail, setDefaultSenderEmail] = useState(
    domainSenders.some((sender) => sender.email === brand?.defaultSenderEmail)
      ? (brand?.defaultSenderEmail ?? '')
      : '',
  );
  const [defaultReplyTo, setDefaultReplyTo] = useState(
    brand?.defaultReplyTo ?? '',
  );
  const [saveSendingBrand, { loading: isSaving }] = useMutation(
    SAVE_SENDING_BRAND,
    { client: apolloCoreClient },
  );
  const [removeSendingBrand, { loading: isRemoving }] = useMutation(
    REMOVE_SENDING_BRAND,
    { client: apolloCoreClient },
  );

  const isComplete =
    isNonEmptyString(name.trim()) &&
    isNonEmptyString(footer.trim()) &&
    footer.length <= SENDING_BRAND_FOOTER_MAXIMUM_LENGTH;

  const handleSave = async () => {
    if (!isComplete || isSaving) {
      return;
    }

    try {
      await saveSendingBrand({
        variables: {
          input: {
            domain,
            name,
            footer,
            defaultSenderEmail: isNonEmptyString(defaultSenderEmail)
              ? defaultSenderEmail
              : null,
            defaultReplyTo: isNonEmptyString(defaultReplyTo.trim())
              ? defaultReplyTo.trim()
              : null,
          },
        },
      });
      enqueueToast({
        status: 'success',
        children: t`Brand saved. New campaigns from ${domain} use its footer.`,
      });
      onChanged();
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const handleRemove = async () => {
    try {
      await removeSendingBrand({ variables: { domain } });
      setName('');
      setFooter('');
      setDefaultSenderEmail('');
      setDefaultReplyTo('');
      onChanged();
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`Brand for ${domain}`}
        description={t`Campaigns from this domain show the brand name and footer above the unsubscribe link. Without a brand they use the campaign server's default footer.`}
        actions={
          isDefined(brand) && (
            <Button
              variant="ghost"
              color="danger"
              size="sm"
              startIcon={<IconTrash />}
              onClick={handleRemove}
              disabled={isRemoving}
            >{t`Remove brand`}</Button>
          )
        }
      />
      <StyledForm>
        <SettingsTextInput
          instanceId={`settings-sending-brand-name-${domain}`}
          label={t`Brand name`}
          value={name}
          onChange={setName}
          fullWidth
        />
        <TextArea
          textAreaId={`settings-sending-brand-footer-${domain}`}
          label={t`Footer: postal address and why people get these emails (${footer.length}/${SENDING_BRAND_FOOTER_MAXIMUM_LENGTH})`}
          value={footer}
          onChange={setFooter}
          minRows={3}
        />
        <StyledRow>
          <Select
            dropdownId={`settings-sending-brand-sender-${domain}`}
            label={t`Default sender`}
            fullWidth
            value={defaultSenderEmail}
            onChange={setDefaultSenderEmail}
            options={[
              { value: '', label: t`None` },
              ...domainSenders.map((sender) => ({
                label: t`${sender.name} <${sender.email}>`,
                value: sender.email,
              })),
            ]}
          />
          <SettingsTextInput
            instanceId={`settings-sending-brand-reply-to-${domain}`}
            label={t`Default reply-to mailbox`}
            value={defaultReplyTo}
            onChange={setDefaultReplyTo}
            fullWidth
          />
        </StyledRow>
        <StyledButtons>
          <Button
            variant="solid"
            color="accent"
            onClick={handleSave}
            loading={isSaving}
            disabled={!isComplete || isSaving}
          >{t`Save brand`}</Button>
        </StyledButtons>
      </StyledForm>
    </Section.Root>
  );
};
