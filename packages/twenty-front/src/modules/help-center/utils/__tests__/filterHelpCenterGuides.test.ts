import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';
import { filterHelpCenterGuides } from '@/help-center/utils/filterHelpCenterGuides';

const buildGuide = (
  guide: Partial<HelpCenterGuide> & Pick<HelpCenterGuide, 'id' | 'title'>,
): HelpCenterGuide => ({
  area: 'TEAM_INBOX',
  summary: '',
  steps: [],
  troubleshooting: [],
  ...guide,
});

const REPLY_GUIDE = buildGuide({
  id: 'reply',
  title: 'Read and reply to an email',
  steps: ['Press Reply, then Send.'],
});

const CAMPAIGN_GUIDE = buildGuide({
  id: 'campaign',
  area: 'CAMPAIGNS',
  title: 'Create a campaign',
  summary: 'Send one email to a whole audience.',
  terms: [{ term: 'Draft', meaning: 'Saved, nothing sent.' }],
});

const DOMAIN_GUIDE = buildGuide({
  id: 'domain',
  area: 'SENDING_DOMAINS',
  title: 'Set up a sending domain',
  warning: 'Only edit the TXT records this page lists.',
  troubleshooting: ['Still Waiting for DNS after an hour.'],
});

const GUIDES = [REPLY_GUIDE, CAMPAIGN_GUIDE, DOMAIN_GUIDE];

describe('filterHelpCenterGuides', () => {
  it.each(['', '   '])('keeps every guide for %p', (searchTerm) => {
    expect(filterHelpCenterGuides(GUIDES, searchTerm)).toEqual(GUIDES);
  });

  it('matches the title, ignoring case', () => {
    expect(filterHelpCenterGuides(GUIDES, 'CAMPAIGN')).toEqual([
      CAMPAIGN_GUIDE,
    ]);
  });

  it.each([
    ['a step', 'send.', [REPLY_GUIDE]],
    ['the summary', 'audience', [CAMPAIGN_GUIDE]],
    ['a term', 'nothing sent', [CAMPAIGN_GUIDE]],
    ['the warning', 'txt records', [DOMAIN_GUIDE]],
    ['a troubleshooting tip', 'waiting for dns', [DOMAIN_GUIDE]],
  ])('matches %s', (_part, searchTerm, expected) => {
    expect(filterHelpCenterGuides(GUIDES, searchTerm)).toEqual(expected);
  });

  it('needs every word, in any order', () => {
    expect(filterHelpCenterGuides(GUIDES, 'email reply')).toEqual([
      REPLY_GUIDE,
    ]);
    expect(filterHelpCenterGuides(GUIDES, 'email dns')).toEqual([]);
  });

  it('returns nothing when no guide matches', () => {
    expect(filterHelpCenterGuides(GUIDES, 'invoice')).toEqual([]);
  });
});
