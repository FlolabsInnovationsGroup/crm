import { t } from '@lingui/core/macro';

import { type HelpCenterArea } from '@/help-center/types/HelpCenterArea';

export const getHelpCenterAreaLabel = (area: HelpCenterArea) => {
  switch (area) {
    case 'GETTING_AROUND':
      return t`Getting around`;
    case 'TEAM_INBOX':
      return t`Team inbox`;
    case 'NEEDS_REVIEW':
      return t`Needs review`;
    case 'PEOPLE':
      return t`People and applicants`;
    case 'FORMS':
      return t`Forms`;
    case 'CAMPAIGNS':
      return t`Campaigns`;
    case 'AUDIENCES':
      return t`Audiences`;
    case 'SENDING_DOMAINS':
      return t`Sending domains`;
    case 'AGREEMENTS':
      return t`Agreements`;
    case 'ANALYTICS':
      return t`Analytics`;
  }
};
