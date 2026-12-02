import { HELP_CENTER_PATH } from '@/help-center/constants/HelpCenterPath';

export const getHelpCenterGuidePath = (guideId: string) =>
  `${HELP_CENTER_PATH}/${guideId}`;
