import { getDomainFromEmailAddress } from '@/campaigns/utils/getDomainFromEmailAddress';

describe('getDomainFromEmailAddress', () => {
  it.each([
    [
      '"RoboCollective" <hello@News.RoboCollective.ai>',
      'news.robocollective.ai',
    ],
    ['"A <b> @ c" <news@news.flobrain.ai>', 'news.flobrain.ai'],
    [
      'Hephaestus <news@news.hephaestus.international>',
      'news.hephaestus.international',
    ],
    [' news@flolabsinnovations.com ', 'flolabsinnovations.com'],
  ])('reads the domain of %s', (address, domain) => {
    expect(getDomainFromEmailAddress(address)).toBe(domain);
  });

  it.each(['', 'no-address', '"Name" <@missing.local>', 'trailing@'])(
    'returns null for %p',
    (address) => {
      expect(getDomainFromEmailAddress(address)).toBeNull();
    },
  );
});
