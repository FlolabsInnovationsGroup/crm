import {
  readCampaignBrandFilter,
  writeCampaignBrandFilter,
} from '@/campaigns/utils/campaignBrandFilterStorage';

describe('campaignBrandFilterStorage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  it('remembers the chosen brand for this viewer', () => {
    expect(readCampaignBrandFilter()).toBe('');

    writeCampaignBrandFilter('news.flobrain.ai');

    expect(readCampaignBrandFilter()).toBe('news.flobrain.ai');
  });

  it('falls back to all brands when storage is blocked', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(() => writeCampaignBrandFilter('news.flobrain.ai')).not.toThrow();
    expect(readCampaignBrandFilter()).toBe('');
  });
});
