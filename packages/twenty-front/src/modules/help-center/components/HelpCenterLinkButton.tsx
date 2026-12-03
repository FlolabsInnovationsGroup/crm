import { t } from '@lingui/core/macro';
import { IconButton } from 'twenty-ui/components/input';
import { IconHelpCircle } from 'twenty-ui/icon';

import { type HelpCenterPageGuideId } from '@/help-center/types/HelpCenterPageGuideId';
import { getHelpCenterGuidePath } from '@/help-center/utils/getHelpCenterGuidePath';
import { NavigationLink } from '@/ui/input/components/NavigationLink';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';

type HelpCenterLinkButtonProps = {
  guideId: HelpCenterPageGuideId;
};

export const HelpCenterLinkButton = ({
  guideId,
}: HelpCenterLinkButtonProps) => {
  const label = t`How to use this page`;

  return (
    <NavigationLink to={getHelpCenterGuidePath(guideId)}>
      {({ href, render }) => (
        <IconButton
          size="sm"
          variant="ghost"
          nativeButton={false}
          role="link"
          href={href}
          render={render}
          aria-label={label}
          tooltip={label}
          tooltipDelay={TooltipDelay.shortDelay}
        >
          <IconHelpCircle />
        </IconButton>
      )}
    </NavigationLink>
  );
};
