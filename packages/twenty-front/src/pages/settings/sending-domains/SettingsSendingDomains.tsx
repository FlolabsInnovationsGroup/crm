import { useLingui } from '@lingui/react/macro';
import { Fragment } from 'react';
import { Section } from 'twenty-ui/components/layout';
import { IconRefresh } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { HelpCenterLinkButton } from '@/help-center/components/HelpCenterLinkButton';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { SettingsSendingBrandSection } from '@/settings/sending-domains/components/SettingsSendingBrandSection';
import { SettingsSendingDomainAddForm } from '@/settings/sending-domains/components/SettingsSendingDomainAddForm';
import { SettingsSendingDomainSection } from '@/settings/sending-domains/components/SettingsSendingDomainSection';
import { SettingsSendingDomainSetupGuide } from '@/settings/sending-domains/components/SettingsSendingDomainSetupGuide';
import { SettingsSendingDomainSetupProgress } from '@/settings/sending-domains/components/SettingsSendingDomainSetupProgress';
import { SettingsSendingSendersSection } from '@/settings/sending-domains/components/SettingsSendingSendersSection';
import { useSendingBrands } from '@/settings/sending-domains/hooks/useSendingBrands';
import { useSendingDomains } from '@/settings/sending-domains/hooks/useSendingDomains';

// dkim-manager creates a new domain's key within about ten seconds.
const REFETCH_AFTER_ADD_DELAY_IN_MILLISECONDS = 12000;

export const SettingsSendingDomains = () => {
  const { t } = useLingui();
  const { sendingDomainList, loading, error, refetch } = useSendingDomains();
  const {
    sendingBrands,
    error: brandsError,
    refetch: refetchBrands,
  } = useSendingBrands();

  const handleRefetch = () => {
    refetch().catch(() => undefined);
  };

  const handleBrandsRefetch = () => {
    refetchBrands().catch(() => undefined);
  };

  const handleAdded = () => {
    handleRefetch();
    setTimeout(handleRefetch, REFETCH_AFTER_ADD_DELAY_IN_MILLISECONDS);
  };

  const isConfigured = sendingDomainList?.isConfigured === true;

  return (
    <SettingsPageLayout
      title={t`Sending domains`}
      tag={<HelpCenterLinkButton guideId="sending-domain-setup" />}
      links={[
        {
          children: t`Workspace`,
          href: getSettingsPath(SettingsPath.General),
        },
        { children: t`Sending domains` },
      ]}
      actionButton={
        isConfigured && (
          <Button
            variant="outline"
            startIcon={<IconRefresh />}
            onClick={handleRefetch}
            loading={loading}
            disabled={loading}
          >{t`Check DNS`}</Button>
        )
      }
    >
      <ToastOnQueryErrorEffect error={error} />
      <ToastOnQueryErrorEffect error={brandsError} />
      <SettingsPageContainer>
        {sendingDomainList?.isConfigured === false && (
          <Section.Root>
            <Section.Header
              title={t`Not set up on this server`}
              description={t`The campaigns mail server is not connected to this CRM. Ask an administrator.`}
            />
          </Section.Root>
        )}
        {isConfigured && (
          <>
            <SettingsSendingDomainSetupGuide
              isOpenByDefault={
                !sendingDomainList.domains.some(
                  (sendingDomain) =>
                    !sendingDomain.isFixed &&
                    sendingDomain.status === 'verified',
                )
              }
            />
            <Section.Root>
              <Section.Header
                title={t`Add a domain`}
                description={t`Each brand sends from its own domain, for example hr@yourbrand.com. Start new domains with small batches to build their reputation. If you prefer to keep campaign mail apart from everyday mail, use a subdomain such as news.yourbrand.com.`}
              />
              <SettingsSendingDomainAddForm onAdded={handleAdded} />
            </Section.Root>
            <SettingsSendingSendersSection
              senders={sendingDomainList.senders}
              onChanged={handleRefetch}
            />
            {sendingDomainList.domains.map((sendingDomain) => {
              const brand =
                sendingBrands?.find(
                  (sendingBrand) =>
                    sendingBrand.domain === sendingDomain.domain,
                ) ?? null;

              return (
                <Fragment key={sendingDomain.domain}>
                  <SettingsSendingDomainSection
                    sendingDomain={sendingDomain}
                    setupProgress={
                      <SettingsSendingDomainSetupProgress
                        sendingDomain={sendingDomain}
                        senders={sendingDomainList.senders}
                        brand={brand}
                        isBrandStepShown={isDefined(sendingBrands)}
                      />
                    }
                    onRemoved={handleRefetch}
                  />
                  {isDefined(sendingBrands) && (
                    <SettingsSendingBrandSection
                      domain={sendingDomain.domain}
                      brand={brand}
                      senders={sendingDomainList.senders}
                      onChanged={handleBrandsRefetch}
                    />
                  )}
                </Fragment>
              );
            })}
          </>
        )}
      </SettingsPageContainer>
    </SettingsPageLayout>
  );
};
