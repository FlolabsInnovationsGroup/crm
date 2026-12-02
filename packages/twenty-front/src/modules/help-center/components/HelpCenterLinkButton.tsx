import { t } from '@lingui/core/macro';
import { Link } from 'react-router-dom';
import { IconButton } from 'twenty-ui/components/input';
import { IconHelpCircle } from 'twenty-ui/icon';

import { type HelpCenterPageGuideId } from '@/help-center/types/HelpCenterPageGuideId';
import { getHelpCenterGuidePath } from '@/help-center/utils/getHelpCenterGuidePath';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

type HelpCenterLinkButtonProps = {
  guideId: HelpCenterPageGuideId;
};

export const HelpCenterLinkButton = ({
  guideId,
}: HelpCenterLinkButtonProps) => {
  const guidePath = getHelpCenterGuidePath(guideId);
  const label = t`How to use this page`;

  return (
    <IconButton
      size="sm"
      variant="ghost"
      nativeButton={false}
      role="link"
      render={<Link to={guidePath} />}
      href={guidePath}
      aria-label={label}
      tooltip={label}
      tooltipDelay={TooltipDelay.shortDelay}
    >
      <IconHelpCircle />
    </IconButton>
  );
};
