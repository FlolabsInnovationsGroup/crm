import { isString } from '@sniptt/guards';

import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

// The sending domain to show; an empty string shows every brand.
export const campaignBrandFilterState = createAtomState<string>({
  key: 'campaignBrandFilterState',
  defaultValue: '',
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
  validateInitFn: isString,
});
