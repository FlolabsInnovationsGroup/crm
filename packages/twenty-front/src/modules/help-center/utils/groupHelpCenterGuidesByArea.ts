import { HELP_CENTER_AREAS } from '@/help-center/constants/HelpCenterAreas';
import { type HelpCenterArea } from '@/help-center/types/HelpCenterArea';
import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const groupHelpCenterGuidesByArea = (
  guides: HelpCenterGuide[],
): { area: HelpCenterArea; guides: HelpCenterGuide[] }[] =>
  HELP_CENTER_AREAS.map((area) => ({
    area,
    guides: guides.filter((guide) => guide.area === area),
  })).filter((group) => group.guides.length > 0);
