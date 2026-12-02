import { NavigationDrawerFormsItem } from '@/form-builder/components/NavigationDrawerFormsItem';
import { NavigationDrawerNotificationsItem } from '@/notifications/components/NavigationDrawerNotificationsItem';
import { NavigationDrawerTeamInboxItem } from '@/team-inbox/components/NavigationDrawerTeamInboxItem';
import { NavigationDrawerAnalyticsItem } from '@/crm-analytics/components/NavigationDrawerAnalyticsItem';
import { NavigationDrawerCampaignsItem } from '@/campaigns/components/NavigationDrawerCampaignsItem';
import { NavigationDrawerAgreementsItem } from '@/agreements/components/NavigationDrawerAgreementsItem';
import { NavigationDrawerHelpCenterItem } from '@/help-center/components/NavigationDrawerHelpCenterItem';
import { NavigationDrawerOpenedSection } from '@/navigation-menu-item/display/sections/components/NavigationDrawerOpenedSection';
import { NavigationDrawerWorkspaceSectionSkeletonLoader } from '@/object-metadata/components/NavigationDrawerWorkspaceSectionSkeletonLoader';

import { styled } from '@linaria/react';
import { lazy, Suspense } from 'react';

import { themeCssVariables } from 'twenty-ui/theme';

const FavoritesSectionDispatcher = lazy(() =>
  import('@/navigation-menu-item/display/sections/favorites/components/FavoritesSectionDispatcher').then(
    (module) => ({
      default: module.FavoritesSectionDispatcher,
    }),
  ),
);

const WorkspaceSectionDispatcher = lazy(() =>
  import('@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionDispatcher').then(
    (module) => ({
      default: module.WorkspaceSectionDispatcher,
    }),
  ),
);

const StyledScrollableItemsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
`;

export const MainNavigationDrawerScrollableItems = () => {
  return (
    <StyledScrollableItemsContainer>
      <NavigationDrawerNotificationsItem />
      <NavigationDrawerTeamInboxItem />
      <NavigationDrawerFormsItem />
      <NavigationDrawerCampaignsItem />
      <NavigationDrawerAgreementsItem />
      <NavigationDrawerAnalyticsItem />
      <NavigationDrawerHelpCenterItem />
      <NavigationDrawerOpenedSection />
      <Suspense fallback={<NavigationDrawerWorkspaceSectionSkeletonLoader />}>
        <FavoritesSectionDispatcher />
        <WorkspaceSectionDispatcher />
      </Suspense>
    </StyledScrollableItemsContainer>
  );
};
