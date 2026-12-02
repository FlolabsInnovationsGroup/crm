import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { Section } from 'twenty-ui/components/layout';
import { IconPlus } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { CampaignAudienceCreateForm } from '@/campaigns/components/CampaignAudienceCreateForm';
import { CampaignAudiencesTable } from '@/campaigns/components/CampaignAudiencesTable';
import { type CampaignAudienceDetails } from '@/campaigns/types/CampaignAudienceDetails';

type CampaignAudiencesSectionProps = {
  audiences: CampaignAudienceDetails[];
  onChanged: () => void;
};

export const CampaignAudiencesSection = ({
  audiences,
  onChanged,
}: CampaignAudiencesSectionProps) => {
  const { t } = useLingui();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreated = () => {
    setIsCreating(false);
    onChanged();
  };

  return (
    <>
      {isCreating && (
        <CampaignAudienceCreateForm
          onCreated={handleCreated}
          onCancel={() => setIsCreating(false)}
        />
      )}
      <Section.Root>
        <Section.Header
          title={t`Audiences`}
          description={t`Who a campaign can go to. Build one from a saved People view or a CSV file.`}
          actions={
            !isCreating ? (
              <Button
                variant="outline"
                size="sm"
                startIcon={<IconPlus />}
                onClick={() => setIsCreating(true)}
              >{t`New audience`}</Button>
            ) : undefined
          }
        />
        {audiences.length > 0 ? (
          <CampaignAudiencesTable audiences={audiences} onChanged={onChanged} />
        ) : (
          <span>{t`No audiences yet.`}</span>
        )}
      </Section.Root>
    </>
  );
};
