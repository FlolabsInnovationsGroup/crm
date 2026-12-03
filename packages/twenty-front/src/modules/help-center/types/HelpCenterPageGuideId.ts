import { type HELP_CENTER_PAGE_GUIDE_IDS } from '@/help-center/constants/HelpCenterPageGuideIds';

export type HelpCenterPageGuideId =
  (typeof HELP_CENTER_PAGE_GUIDE_IDS)[keyof typeof HELP_CENTER_PAGE_GUIDE_IDS];
