import { styled } from '@linaria/react';
import { t } from '@lingui/core/macro';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { SearchInput } from 'twenty-ui/components/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { HelpCenterGuideList } from '@/help-center/components/HelpCenterGuideList';
import { HelpCenterGuideView } from '@/help-center/components/HelpCenterGuideView';
import { filterHelpCenterGuides } from '@/help-center/utils/filterHelpCenterGuides';
import { getHelpCenterGuides } from '@/help-center/utils/getHelpCenterGuides';

const StyledLayout = styled.div`
  display: flex;
  height: 100%;
  min-height: 0;
`;

const StyledSidebar = styled.nav`
  border-right: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  flex: 0 0 280px;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[4]} ${themeCssVariables.spacing[3]};
`;

const StyledMain = styled.div`
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[6]} ${themeCssVariables.spacing[8]};
`;

const StyledEmpty = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  margin: 0;
`;

export const HelpCenterContent = () => {
  const { guideId } = useParams<{ guideId?: string }>();
  const [searchTerm, setSearchTerm] = useState('');

  const guides = getHelpCenterGuides();
  const visibleGuides = filterHelpCenterGuides(guides, searchTerm);
  const selectedGuide = isDefined(guideId)
    ? guides.find((guide) => guide.id === guideId)
    : guides[0];

  return (
    <StyledLayout>
      <StyledSidebar aria-label={t`Guides`}>
        <SearchInput
          placeholder={t`Search the guides`}
          value={searchTerm}
          onValueChange={setSearchTerm}
        />
        <HelpCenterGuideList
          guides={visibleGuides}
          selectedGuideId={selectedGuide?.id ?? null}
        />
      </StyledSidebar>
      <StyledMain>
        {isDefined(selectedGuide) ? (
          <HelpCenterGuideView key={selectedGuide.id} guide={selectedGuide} />
        ) : (
          <StyledEmpty>{t`This guide doesn't exist anymore. Pick one from the list.`}</StyledEmpty>
        )}
      </StyledMain>
    </StyledLayout>
  );
};
