import { t } from '@lingui/core/macro';
import { useLocation } from 'react-router-dom';
import { IconHelpCircle } from 'twenty-ui/icon';

import { HELP_CENTER_PATH } from '@/help-center/constants/HelpCenterPath';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';

export const NavigationDrawerHelpCenterItem = () => {
  const location = useLocation();

  return (
    <NavigationDrawerItem
      label={t`Help`}
      Icon={IconHelpCircle}
      to={HELP_CENTER_PATH}
      active={location.pathname.startsWith(HELP_CENTER_PATH)}
    />
  );
};
