import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterGuideSearchText = (guide: HelpCenterGuide) =>
  [
    guide.title,
    guide.summary,
    ...guide.steps,
    ...(guide.terms ?? []).flatMap(({ term, meaning }) => [term, meaning]),
    guide.warning ?? '',
    ...guide.troubleshooting,
  ]
    .join('\n')
    .toLowerCase();
