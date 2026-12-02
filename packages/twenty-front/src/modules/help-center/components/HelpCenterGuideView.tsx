import { styled } from '@linaria/react';
import { t } from '@lingui/core/macro';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Callout } from 'twenty-ui/components/feedback';
import { IconAlertTriangle, IconArrowRight } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';
import { getHelpCenterAreaLabel } from '@/help-center/utils/getHelpCenterAreaLabel';

const StyledArticle = styled.article`
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[6]};
  max-width: 720px;
`;

const StyledHeader = styled.header`
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledArea = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledTitle = styled.h2`
  font-size: ${themeCssVariables.font.size.xl};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin: 0;
`;

const StyledSummary = styled.p`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  margin: 0;
`;

const StyledSection = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledSectionTitle = styled.h3`
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin: 0;
`;

const StyledList = styled.ol`
  display: flex;
  flex-direction: column;
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  margin: 0;
  padding-left: ${themeCssVariables.spacing[6]};
`;

const StyledBulletList = styled.ul`
  color: ${themeCssVariables.font.color.secondary};
  display: flex;
  flex-direction: column;
  font-size: ${themeCssVariables.font.size.md};
  gap: ${themeCssVariables.spacing[2]};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  margin: 0;
  padding-left: ${themeCssVariables.spacing[6]};
`;

const StyledTerms = styled.dl`
  border: 1px solid ${themeCssVariables.border.color.light};
  border-radius: ${themeCssVariables.border.radius.md};
  display: grid;
  font-size: ${themeCssVariables.font.size.md};
  grid-template-columns: minmax(120px, max-content) 1fr;
  margin: 0;
  overflow: hidden;
`;

const StyledTerm = styled.dt`
  background: ${themeCssVariables.background.secondary};
  border-top: 1px solid ${themeCssVariables.border.color.light};
  font-weight: ${themeCssVariables.font.weight.medium};
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};

  &:first-of-type {
    border-top: none;
  }
`;

const StyledMeaning = styled.dd`
  border-top: 1px solid ${themeCssVariables.border.color.light};
  color: ${themeCssVariables.font.color.secondary};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  margin: 0;
  padding: ${themeCssVariables.spacing[2]} ${themeCssVariables.spacing[3]};

  &:first-of-type {
    border-top: none;
  }
`;

type HelpCenterGuideViewProps = {
  guide: HelpCenterGuide;
};

export const HelpCenterGuideView = ({ guide }: HelpCenterGuideViewProps) => (
  <StyledArticle aria-labelledby={`help-center-guide-${guide.id}`}>
    <StyledHeader>
      <StyledArea>{getHelpCenterAreaLabel(guide.area)}</StyledArea>
      <StyledTitle id={`help-center-guide-${guide.id}`}>
        {guide.title}
      </StyledTitle>
      <StyledSummary>{guide.summary}</StyledSummary>
      {isDefined(guide.pageLink) && (
        <Button
          variant="outline"
          size="sm"
          endIcon={<IconArrowRight />}
          nativeButton={false}
          role="link"
          render={<Link to={guide.pageLink.path} />}
          href={guide.pageLink.path}
        >
          {guide.pageLink.label}
        </Button>
      )}
    </StyledHeader>
    <StyledSection>
      <StyledSectionTitle>{t`Steps`}</StyledSectionTitle>
      <StyledList>
        {guide.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </StyledList>
    </StyledSection>
    {isDefined(guide.warning) && (
      <Callout
        status="warning"
        title={t`Take care`}
        description={guide.warning}
        icon={<IconAlertTriangle aria-hidden="true" />}
      />
    )}
    {isNonEmptyArray(guide.terms) && (
      <StyledSection>
        <StyledSectionTitle>{t`Good to know`}</StyledSectionTitle>
        <StyledTerms>
          {guide.terms.map(({ term, meaning }) => (
            <Fragment key={term}>
              <StyledTerm>{term}</StyledTerm>
              <StyledMeaning>{meaning}</StyledMeaning>
            </Fragment>
          ))}
        </StyledTerms>
      </StyledSection>
    )}
    <StyledSection>
      <StyledSectionTitle>{t`If something goes wrong`}</StyledSectionTitle>
      <StyledBulletList>
        {guide.troubleshooting.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </StyledBulletList>
    </StyledSection>
  </StyledArticle>
);
