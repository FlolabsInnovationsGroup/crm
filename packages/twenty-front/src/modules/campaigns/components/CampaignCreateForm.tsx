import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { CREATE_CAMPAIGN } from '@/campaigns/graphql/mutations/campaignMutations';
import { useCampaignMutation } from '@/campaigns/hooks/useCampaignMutation';
import { type CampaignsOverview } from '@/campaigns/types/Campaign';
import { getBrandLabel } from '@/campaigns/utils/getBrandLabel';
import { getBrandSenderDefaults } from '@/campaigns/utils/getBrandSenderDefaults';
import { useSendingDomains } from '@/settings/sending-domains/hooks/useSendingDomains';
import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TextArea } from '@/ui/input/components/TextArea';

const StyledForm = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledRow = styled.div`
  align-items: flex-end;
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: 1fr 1fr;
`;

const StyledAddressRow = styled.div`
  align-items: flex-end;
  display: grid;
  gap: ${themeCssVariables.spacing[2]};
  grid-template-columns: 1fr auto;
`;

const StyledAt = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  padding-bottom: ${themeCssVariables.spacing[2]};
`;

const StyledButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: flex-end;
`;

type CampaignCreateFormProps = {
  overview: CampaignsOverview;
  brands: SendingBrand[];
  onCreated: () => void;
  onCancel: () => void;
};

export const CampaignCreateForm = ({
  overview,
  brands,
  onCreated,
  onCancel,
}: CampaignCreateFormProps) => {
  const { t } = useLingui();
  const createCampaign = useCampaignMutation(CREATE_CAMPAIGN);

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [fromName, setFromName] = useState('');
  const [fromLocalPart, setFromLocalPart] = useState('news');
  const [fromDomain, setFromDomain] = useState('');
  const [audienceId, setAudienceId] = useState<number | null>(
    overview.audiences[0]?.id ?? null,
  );
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const { sendingDomainList } = useSendingDomains();
  const verifiedSenders = (sendingDomainList?.senders ?? []).filter((sender) =>
    overview.fromDomains.includes(sender.email.split('@')[1]),
  );
  const senders = verifiedSenders.filter(
    (sender) => sender.email.split('@')[1] === fromDomain,
  );

  const handleBrandChange = (domain: string) => {
    const defaults = getBrandSenderDefaults(
      brands.find((brand) => brand.domain === domain) ?? null,
      verifiedSenders,
    );

    setFromDomain(domain);
    setFromName(defaults.fromName);
    setReplyTo(defaults.replyTo);

    if (defaults.fromLocalPart !== null) {
      setFromLocalPart(defaults.fromLocalPart);
    }
  };

  const handleSenderChange = (senderEmail: string) => {
    const sender = senders.find(({ email }) => email === senderEmail);

    if (!isDefined(sender)) {
      return;
    }

    const [localPart, domain] = sender.email.split('@');

    setFromName(sender.name);
    setFromLocalPart(localPart);
    setFromDomain(domain);
    setReplyTo(sender.replyTo);
  };

  const isComplete =
    [name, subject, fromName, fromLocalPart, fromDomain, body].every((value) =>
      isNonEmptyString(value.trim()),
    ) && audienceId !== null;

  const handleCreate = async () => {
    if (!isComplete || audienceId === null) {
      return;
    }

    const isCreated = await createCampaign.run(
      {
        input: {
          name,
          subject,
          fromName,
          fromLocalPart,
          fromDomain,
          replyTo: isNonEmptyString(replyTo.trim()) ? replyTo.trim() : null,
          audienceIds: [audienceId],
          body,
        },
      },
      t`Draft saved. Send yourself a test before starting it.`,
    );

    if (isCreated) {
      onCreated();
    }
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`New campaign`}
        description={t`Saved as a draft. Nothing is sent until you press Start.`}
      />
      <StyledForm>
        <StyledRow>
          <SettingsTextInput
            instanceId="campaign-name"
            label={t`Name (for your team)`}
            value={name}
            onChange={setName}
            fullWidth
          />
          <Select
            dropdownId="campaign-brand"
            label={t`Brand`}
            fullWidth
            value={fromDomain}
            onChange={handleBrandChange}
            emptyOption={{ value: '', label: t`Pick a brand` }}
            options={overview.fromDomains.map((domain) => {
              const brandLabel = getBrandLabel(domain, brands);

              return {
                label:
                  brandLabel === domain ? domain : t`${brandLabel} (${domain})`,
                value: domain,
              };
            })}
          />
        </StyledRow>
        <SettingsTextInput
          instanceId="campaign-subject"
          label={t`Subject`}
          value={subject}
          onChange={setSubject}
          fullWidth
        />
        {senders.length > 0 && (
          <Select
            dropdownId="campaign-sender"
            label={t`Saved sender`}
            fullWidth
            value={
              senders.find(
                (sender) => sender.email === `${fromLocalPart}@${fromDomain}`,
              )?.email
            }
            onChange={handleSenderChange}
            options={senders.map((sender) => ({
              label: t`${sender.name} <${sender.email}>`,
              value: sender.email,
            }))}
          />
        )}
        <StyledRow>
          <SettingsTextInput
            instanceId="campaign-from-name"
            label={t`Sender name`}
            value={fromName}
            onChange={setFromName}
            fullWidth
          />
          <Select
            dropdownId="campaign-audience"
            label={t`Audience`}
            fullWidth
            value={audienceId ?? undefined}
            onChange={setAudienceId}
            options={overview.audiences.map((audience) => ({
              label: t`${audience.name} (${audience.subscriberCount})`,
              value: audience.id,
            }))}
          />
        </StyledRow>
        <StyledAddressRow>
          <SettingsTextInput
            instanceId="campaign-from-local-part"
            label={t`Sender address`}
            value={fromLocalPart}
            onChange={setFromLocalPart}
            fullWidth
          />
          <StyledAt>@{fromDomain}</StyledAt>
        </StyledAddressRow>
        <SettingsTextInput
          instanceId="campaign-reply-to"
          label={t`Reply-to mailbox (where replies go)`}
          value={replyTo}
          onChange={setReplyTo}
          fullWidth
        />
        <TextArea
          textAreaId="campaign-body"
          label={t`Content (Markdown: # heading, **bold**, [link](https://…))`}
          value={body}
          onChange={setBody}
          minRows={10}
        />
        <StyledButtons>
          <Button variant="ghost" onClick={onCancel}>{t`Cancel`}</Button>
          <Button
            variant="solid"
            color="accent"
            onClick={handleCreate}
            loading={createCampaign.loading}
            disabled={!isComplete || createCampaign.loading}
          >{t`Save draft`}</Button>
        </StyledButtons>
      </StyledForm>
    </Section.Root>
  );
};
