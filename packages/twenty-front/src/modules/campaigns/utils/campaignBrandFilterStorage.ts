import { isString } from '@sniptt/guards';

const CAMPAIGN_BRAND_FILTER_STORAGE_KEY = 'campaigns.brandFilter';

// Storage can be blocked (private windows, cleared site data); the filter then resets to all brands.
export const readCampaignBrandFilter = (): string => {
  try {
    const value = localStorage.getItem(CAMPAIGN_BRAND_FILTER_STORAGE_KEY);

    return isString(value) ? value : '';
  } catch {
    return '';
  }
};

export const writeCampaignBrandFilter = (domain: string): void => {
  try {
    localStorage.setItem(CAMPAIGN_BRAND_FILTER_STORAGE_KEY, domain);
  } catch {
    return;
  }
};
