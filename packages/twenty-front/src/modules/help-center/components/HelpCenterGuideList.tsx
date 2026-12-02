import { styled } from '@linaria/react';
import { t } from '@lingui/core/macro';
import { Link } from 'react-router-dom';
import { themeCssVariables } from 'twenty-ui/theme';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';
import { getHelpCenterAreaLabel } from '@/help-center/utils/getHelpCenterAreaLabel';
import { getHelpCenterGuidePath } from '@/help-center/utils/getHelpCenterGuidePath';
import { groupHelpCenterGuidesByArea } from '@/help-center/utils/groupHelpCenterGuidesByArea';

const StyledGroups = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledGroup = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledGroupTitle = styled.h2`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin: 0;
  padding: 0 ${themeCssVariables.spacing[2]};
  text-transform: uppercase;
`;

const StyledGuideList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
  list-style: none;
  margin: 0;
  padding: 0;
`;

const StyledGuideLink = styled(Link)`
  border-radius: ${themeCssVariables.border.radius.sm};
  color: ${themeCssVariables.font.color.secondary};
  display: block;
  font-size: ${themeCssVariables.font.size.md};
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
  text-decoration: none;

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
    color: ${themeCssVariables.font.color.primary};
  }

  &[aria-current='page'] {
    background: ${themeCssVariables.background.transparent.medium};
    color: ${themeCssVariables.font.color.primary};
    font-weight: ${themeCssVariables.font.weight.medium};
  }
`;

const StyledEmpty = styled.p`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.md};
  margin: 0;
  padding: 0 ${themeCssVariables.spacing[2]};
`;

type HelpCenterGuideListProps = {
  guides: HelpCenterGuide[];
  selectedGuideId: string | null;
};

export const HelpCenterGuideList = ({
  guides,
  selectedGuideId,
}: HelpCenterGuideListProps) => {
  if (guides.length === 0) {
    return <StyledEmpty>{t`No guide matches your search.`}</StyledEmpty>;
  }

  return (
    <StyledGroups>
      {groupHelpCenterGuidesByArea(guides).map(
        ({ area, guides: areaGuides }) => {
          const areaLabel = getHelpCenterAreaLabel(area);

          return (
            <StyledGroup key={area} aria-label={areaLabel}>
              <StyledGroupTitle>{areaLabel}</StyledGroupTitle>
              <StyledGuideList>
                {areaGuides.map((guide) => (
                  <li key={guide.id}>
                    <StyledGuideLink
                      to={getHelpCenterGuidePath(guide.id)}
                      aria-current={
                        guide.id === selectedGuideId ? 'page' : undefined
                      }
                    >
                      {guide.title}
                    </StyledGuideLink>
                  </li>
                ))}
              </StyledGuideList>
            </StyledGroup>
          );
        },
      )}
    </StyledGroups>
  );
};
