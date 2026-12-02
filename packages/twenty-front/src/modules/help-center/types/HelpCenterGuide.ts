import { type HelpCenterArea } from '@/help-center/types/HelpCenterArea';
import { type HelpCenterGuideTerm } from '@/help-center/types/HelpCenterGuideTerm';
import { type HelpCenterPageLink } from '@/help-center/types/HelpCenterPageLink';

export type HelpCenterGuide = {
  id: string;
  area: HelpCenterArea;
  title: string;
  summary: string;
  steps: string[];
  terms?: HelpCenterGuideTerm[];
  warning?: string;
  troubleshooting: string[];
  pageLink?: HelpCenterPageLink;
};
