import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';
import { getHelpCenterGuideSearchText } from '@/help-center/utils/getHelpCenterGuideSearchText';

// Every word must appear somewhere in the guide, in any order.
export const filterHelpCenterGuides = (
  guides: HelpCenterGuide[],
  searchTerm: string,
): HelpCenterGuide[] => {
  const words = searchTerm.toLowerCase().split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return guides;
  }

  return guides.filter((guide) => {
    const searchText = getHelpCenterGuideSearchText(guide);

    return words.every((word) => searchText.includes(word));
  });
};
