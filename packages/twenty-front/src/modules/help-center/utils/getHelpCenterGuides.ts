import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';
import { getHelpCenterAgreementGuides } from '@/help-center/utils/getHelpCenterAgreementGuides';
import { getHelpCenterAnalyticsGuides } from '@/help-center/utils/getHelpCenterAnalyticsGuides';
import { getHelpCenterAudienceGuides } from '@/help-center/utils/getHelpCenterAudienceGuides';
import { getHelpCenterCampaignGuides } from '@/help-center/utils/getHelpCenterCampaignGuides';
import { getHelpCenterFormGuides } from '@/help-center/utils/getHelpCenterFormGuides';
import { getHelpCenterGettingAroundGuides } from '@/help-center/utils/getHelpCenterGettingAroundGuides';
import { getHelpCenterNeedsReviewGuides } from '@/help-center/utils/getHelpCenterNeedsReviewGuides';
import { getHelpCenterPeopleGuides } from '@/help-center/utils/getHelpCenterPeopleGuides';
import { getHelpCenterSendingDomainGuides } from '@/help-center/utils/getHelpCenterSendingDomainGuides';
import { getHelpCenterTeamInboxGuides } from '@/help-center/utils/getHelpCenterTeamInboxGuides';

// Built on call so the text follows the active language.
export const getHelpCenterGuides = (): HelpCenterGuide[] => [
  ...getHelpCenterGettingAroundGuides(),
  ...getHelpCenterTeamInboxGuides(),
  ...getHelpCenterNeedsReviewGuides(),
  ...getHelpCenterPeopleGuides(),
  ...getHelpCenterFormGuides(),
  ...getHelpCenterCampaignGuides(),
  ...getHelpCenterAudienceGuides(),
  ...getHelpCenterSendingDomainGuides(),
  ...getHelpCenterAgreementGuides(),
  ...getHelpCenterAnalyticsGuides(),
];
