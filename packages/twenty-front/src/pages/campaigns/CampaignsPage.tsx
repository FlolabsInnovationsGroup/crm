import { styled } from '@linaria/react';
import { t } from '@lingui/core/macro';
import { useState } from 'react';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconPlus, IconSend } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { CampaignAudiencesSection } from '@/campaigns/components/CampaignAudiencesSection';
import { CampaignCreateForm } from '@/campaigns/components/CampaignCreateForm';
import { CampaignsBrandFilter } from '@/campaigns/components/CampaignsBrandFilter';
import { CampaignsTable } from '@/campaigns/components/CampaignsTable';
import { useCampaignAudiences } from '@/campaigns/hooks/useCampaignAudiences';
import { useCampaignsOverview } from '@/campaigns/hooks/useCampaignsOverview';
import { campaignBrandFilterState } from '@/campaigns/states/campaignBrandFilterState';
import { filterCampaignsByDomain } from '@/campaigns/utils/filterCampaignsByDomain';
import { getCampaignBrandDomains } from '@/campaigns/utils/getCampaignBrandDomains';
import { getPickableCampaignAudiences } from '@/campaigns/utils/getPickableCampaignAudiences';
import { HelpCenterLinkButton } from '@/help-center/components/HelpCenterLinkButton';
import { useSendingBrands } from '@/settings/sending-domains/hooks/useSendingBrands';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';

const StyledContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[8]};
  padding: ${themeCssVariables.spacing[6]};
`;

export const CampaignsPage = () => {
  const theme = useTheme();
  const { overview, loading, error, refetch } = useCampaignsOverview();
  const [isCreating, setIsCreating] = useState(false);
  const { sendingBrands, refetch: refetchBrands } = useSendingBrands();
  const brands = sendingBrands ?? [];
  const [campaignBrandFilter, setCampaignBrandFilter] = useAtomState(
    campaignBrandFilterState,
  );

  const {
    audiences,
    error: audiencesError,
    refetch: refetchAudiences,
  } = useCampaignAudiences();

  const handleRefetch = () => {
    refetch().catch(() => undefined);
    refetchBrands().catch(() => undefined);
    refetchAudiences().catch(() => undefined);
  };

  // Only the audiences query knows which lists are still filling, so nothing is offered until it loads.
  const pickerAudiences = isDefined(audiences)
    ? getPickableCampaignAudiences(audiences)
    : [];

  const handleCreated = () => {
    setIsCreating(false);
    handleRefetch();
  };

  const brandDomains = getCampaignBrandDomains(
    overview?.campaigns ?? [],
    overview?.fromDomains ?? [],
  );
  // A saved filter for a brand that no longer exists shows every campaign.
  const filteredCampaigns = filterCampaignsByDomain(
    overview?.campaigns ?? [],
    brandDomains.includes(campaignBrandFilter) ? campaignBrandFilter : '',
  );

  const canCreate =
    overview?.isConfigured === true &&
    overview.fromDomains.length > 0 &&
    pickerAudiences.length > 0;

  return (
    <>
      <PageTitle title={t`Campaigns`} />
      <PageCardLayout
        header={
          <PageCardHeader
            icon={
              <IconSend
                size={theme.icon.size.md}
                stroke={theme.icon.stroke.sm}
              />
            }
            title={t`Campaigns`}
            tag={<HelpCenterLinkButton guideId="campaigns-create" />}
            actionButton={
              canCreate && !isCreating ? (
                <Button
                  variant="solid"
                  color="accent"
                  size="sm"
                  startIcon={<IconPlus />}
                  onClick={() => setIsCreating(true)}
                >{t`New campaign`}</Button>
              ) : undefined
            }
          />
        }
      >
        <ToastOnQueryErrorEffect error={error} />
        <ToastOnQueryErrorEffect error={audiencesError} />
        <StyledContent>
          {loading && overview === undefined && (
            <span>{t`Loading campaigns…`}</span>
          )}
          {overview?.isConfigured === false && (
            <Section.Root>
              <Section.Header
                title={t`Campaigns are not set up`}
                description={t`The campaign server is not connected to this CRM. Ask an administrator.`}
              />
            </Section.Root>
          )}
          {overview?.isConfigured === true &&
            overview.fromDomains.length === 0 && (
              <Section.Root>
                <Section.Header
                  title={t`No verified sending domain yet`}
                  description={t`Add one in Settings > Sending domains, then come back.`}
                  actions={
                    <Button
                      variant="outline"
                      size="sm"
                      href={getSettingsPath(SettingsPath.SendingDomains)}
                    >{t`Sending domains`}</Button>
                  }
                />
              </Section.Root>
            )}
          {isCreating && overview?.isConfigured === true && (
            <CampaignCreateForm
              overview={{ ...overview, audiences: pickerAudiences }}
              brands={brands}
              onCreated={handleCreated}
              onCancel={() => setIsCreating(false)}
            />
          )}
          {overview?.isConfigured === true && (
            <Section.Root>
              <Section.Header
                title={t`All campaigns`}
                description={t`Newest first. Numbers refresh when you reopen this page.`}
                actions={
                  <CampaignsBrandFilter
                    domains={brandDomains}
                    brands={brands}
                    value={campaignBrandFilter}
                    onChange={setCampaignBrandFilter}
                  />
                }
              />
              {filteredCampaigns.length > 0 ? (
                <CampaignsTable
                  campaigns={filteredCampaigns}
                  brands={brands}
                  onChanged={handleRefetch}
                />
              ) : overview.campaigns.length > 0 ? (
                <span>{t`No campaigns for this brand yet.`}</span>
              ) : (
                <span>{t`No campaigns yet.`}</span>
              )}
            </Section.Root>
          )}
          {overview?.isConfigured === true && (
            <CampaignAudiencesSection
              audiences={audiences ?? []}
              onChanged={handleRefetch}
            />
          )}
        </StyledContent>
      </PageCardLayout>
    </>
  );
};
