import { type Campaign } from '@/campaigns/types/Campaign';
import { filterCampaignsByDomain } from '@/campaigns/utils/filterCampaignsByDomain';
import { getBrandLabel } from '@/campaigns/utils/getBrandLabel';
import { getBrandSenderDefaults } from '@/campaigns/utils/getBrandSenderDefaults';
import { getCampaignBrandDomains } from '@/campaigns/utils/getCampaignBrandDomains';
import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import { type SendingSender } from '@/settings/sending-domains/types/SendingDomain';

const buildCampaign = (id: number, fromEmail: string): Campaign => ({
  id,
  name: `Campaign ${id}`,
  subject: 'News',
  fromEmail,
  status: 'draft',
  listNames: [],
  toSend: 0,
  sent: 0,
  views: 0,
  clicks: 0,
  bounces: 0,
  createdAt: '2026-12-01T09:00:00Z',
  startedAt: null,
});

const CAMPAIGNS = [
  buildCampaign(1, '"RoboCollective" <hello@news.robocollective.ai>'),
  buildCampaign(2, '"FloBrain" <news@news.flobrain.ai>'),
  buildCampaign(3, '"Old" <news@old.example.com>'),
];

const ROBOCOLLECTIVE_BRAND: SendingBrand = {
  domain: 'news.robocollective.ai',
  name: 'RoboCollective',
  footer: '1 Main St, Austin TX',
  defaultSenderEmail: 'hello@news.robocollective.ai',
  defaultReplyTo: null,
};

const SENDERS: SendingSender[] = [
  {
    name: 'Robo Team',
    email: 'hello@news.robocollective.ai',
    replyTo: 'team@robocollective.ai',
    canReceiveReplies: true,
  },
];

describe('campaign brand helpers', () => {
  it('filters campaigns by the domain of their sender, empty meaning all', () => {
    expect(
      filterCampaignsByDomain(CAMPAIGNS, 'news.flobrain.ai').map(
        ({ id }) => id,
      ),
    ).toEqual([2]);
    expect(filterCampaignsByDomain(CAMPAIGNS, '')).toHaveLength(3);
  });

  it('labels a domain with its brand name, or the domain itself', () => {
    expect(
      getBrandLabel('news.robocollective.ai', [ROBOCOLLECTIVE_BRAND]),
    ).toBe('RoboCollective');
    expect(getBrandLabel('news.flobrain.ai', [ROBOCOLLECTIVE_BRAND])).toBe(
      'news.flobrain.ai',
    );
  });

  it('lists verified domains and the domains of older campaigns once', () => {
    expect(
      getCampaignBrandDomains(CAMPAIGNS, [
        'news.robocollective.ai',
        'news.hephaestus.international',
      ]),
    ).toEqual([
      'news.flobrain.ai',
      'news.hephaestus.international',
      'news.robocollective.ai',
      'old.example.com',
    ]);
  });

  it('fills sender and reply-to from the brand default sender', () => {
    expect(getBrandSenderDefaults(ROBOCOLLECTIVE_BRAND, SENDERS)).toEqual({
      fromName: 'Robo Team',
      fromLocalPart: 'hello',
      replyTo: 'team@robocollective.ai',
    });
  });

  it('prefers the brand reply-to and falls back to the brand name', () => {
    expect(
      getBrandSenderDefaults(
        {
          ...ROBOCOLLECTIVE_BRAND,
          defaultSenderEmail: null,
          defaultReplyTo: 'hello@robocollective.ai',
        },
        SENDERS,
      ),
    ).toEqual({
      fromName: 'RoboCollective',
      fromLocalPart: null,
      replyTo: 'hello@robocollective.ai',
    });
  });

  it('clears sender name and reply-to for a domain without a brand', () => {
    expect(getBrandSenderDefaults(null, SENDERS)).toEqual({
      fromName: '',
      fromLocalPart: null,
      replyTo: '',
    });
  });
});
