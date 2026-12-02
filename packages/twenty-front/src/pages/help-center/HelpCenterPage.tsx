import { t } from '@lingui/core/macro';
import { IconHelpCircle } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

import { HelpCenterContent } from '@/help-center/components/HelpCenterContent';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';

export const HelpCenterPage = () => {
  const theme = useTheme();

  return (
    <>
      <PageTitle title={t`Help`} />
      <PageCardLayout
        header={
          <PageCardHeader
            icon={
              <IconHelpCircle
                size={theme.icon.size.md}
                stroke={theme.icon.stroke.sm}
              />
            }
            title={t`Help`}
          />
        }
      >
        <HelpCenterContent />
      </PageCardLayout>
    </>
  );
};
