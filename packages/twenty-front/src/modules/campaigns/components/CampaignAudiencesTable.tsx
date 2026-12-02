import { useLingui } from '@lingui/react/macro';
import { IconRefresh } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { CampaignAudienceSyncCell } from '@/campaigns/components/CampaignAudienceSyncCell';
import { REFRESH_CAMPAIGN_AUDIENCE } from '@/campaigns/graphql/mutations/campaignAudienceMutations';
import { useCampaignMutation } from '@/campaigns/hooks/useCampaignMutation';
import { type CampaignAudienceDetails } from '@/campaigns/types/CampaignAudienceDetails';
import { isCampaignAudienceSyncing } from '@/campaigns/utils/isCampaignAudienceSyncing';
import { Table } from '@/ui/layout/table/components/Table';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';

const GRID_COLUMNS =
  'minmax(0, 1.4fr) minmax(0, 1.2fr) 96px minmax(0, 2fr) 112px';

type CampaignAudiencesTableProps = {
  audiences: CampaignAudienceDetails[];
  onChanged: () => void;
};

export const CampaignAudiencesTable = ({
  audiences,
  onChanged,
}: CampaignAudiencesTableProps) => {
  const { t } = useLingui();
  const refresh = useCampaignMutation(REFRESH_CAMPAIGN_AUDIENCE);

  const getSourceLabel = (audience: CampaignAudienceDetails) => {
    switch (audience.source) {
      case 'crmView': {
        const viewName = audience.viewName ?? t`deleted view`;

        return t`CRM view: ${viewName}`;
      }
      case 'csv':
        return t`CSV upload`;
      case 'listmonk':
        return t`Created on the campaign server`;
    }
  };

  const handleRefresh = async (audience: CampaignAudienceDetails) => {
    const isStarted = await refresh.run(
      { listId: audience.id },
      t`Adding people who now match "${audience.name}". Nobody is removed.`,
    );

    if (isStarted) {
      onChanged();
    }
  };

  return (
    <Table>
      <TableRow gridAutoColumns={GRID_COLUMNS}>
        <TableHeader>{t`Audience`}</TableHeader>
        <TableHeader>{t`Source`}</TableHeader>
        <TableHeader align="right">{t`Subscribers`}</TableHeader>
        <TableHeader>{t`Last update`}</TableHeader>
        <TableHeader />
      </TableRow>
      {audiences.map((audience) => {
        const isSyncing = isCampaignAudienceSyncing(audience);

        return (
          <TableRow key={audience.id} gridAutoColumns={GRID_COLUMNS}>
            <TableCell
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
            >
              {audience.name}
            </TableCell>
            <TableCell
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
            >
              {getSourceLabel(audience)}
            </TableCell>
            <TableCell align="right">{audience.subscriberCount}</TableCell>
            <TableCell overflow="hidden">
              <CampaignAudienceSyncCell audience={audience} />
            </TableCell>
            <TableCell align="right">
              {audience.source === 'crmView' &&
                audience.sync?.listRemoved !== true && (
                  <Button
                    size="sm"
                    variant="ghost"
                    startIcon={<IconRefresh />}
                    loading={isSyncing}
                    disabled={isSyncing || refresh.loading}
                    onClick={() => handleRefresh(audience)}
                  >{t`Refresh`}</Button>
                )}
            </TableCell>
          </TableRow>
        );
      })}
    </Table>
  );
};
