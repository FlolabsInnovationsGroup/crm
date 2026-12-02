import { useLingui } from '@lingui/react/macro';

import { getBrandLabel } from '@/campaigns/utils/getBrandLabel';
import { type SendingBrand } from '@/settings/sending-domains/types/SendingBrand';
import { Select } from '@/ui/input/components/Select';

type CampaignsBrandFilterProps = {
  domains: string[];
  brands: SendingBrand[];
  value: string;
  onChange: (domain: string) => void;
};

export const CampaignsBrandFilter = ({
  domains,
  brands,
  value,
  onChange,
}: CampaignsBrandFilterProps) => {
  const { t } = useLingui();

  return (
    <Select
      dropdownId="campaigns-brand-filter"
      label={t`Brand`}
      value={domains.includes(value) ? value : ''}
      onChange={onChange}
      options={[
        { value: '', label: t`All brands` },
        ...domains.map((domain) => ({
          label: getBrandLabel(domain, brands),
          value: domain,
        })),
      ]}
    />
  );
};
