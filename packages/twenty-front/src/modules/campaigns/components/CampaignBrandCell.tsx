import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { getBrandLabel } from '@/campaigns/utils/getBrandLabel';
import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';

const StyledBrand = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const StyledText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledDomain = styled(StyledText)`
  color: ${themeCssVariables.font.color.tertiary};
`;

type CampaignBrandCellProps = {
  domain: string;
  brands: SendingBrand[];
};

export const CampaignBrandCell = ({
  domain,
  brands,
}: CampaignBrandCellProps) => {
  const label = getBrandLabel(domain, brands);

  return (
    <StyledBrand>
      <StyledText>{label}</StyledText>
      {label !== domain && <StyledDomain>{domain}</StyledDomain>}
    </StyledBrand>
  );
};
