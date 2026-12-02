import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import {
  type CampaignAudienceDetails,
  type CampaignAudienceSyncErrorCode,
} from '@/campaigns/types/CampaignAudienceDetails';
import { beautifyPastDateRelativeToNow } from '~/utils/date-utils';

const StyledText = styled.span<{ isError?: boolean }>`
  color: ${({ isError }) =>
    isError
      ? themeCssVariables.font.color.danger
      : themeCssVariables.font.color.secondary};
`;

type CampaignAudienceSyncCellProps = {
  audience: CampaignAudienceDetails;
};

export const CampaignAudienceSyncCell = ({
  audience,
}: CampaignAudienceSyncCellProps) => {
  const { t } = useLingui();
  const { sync, lastSyncedAt } = audience;

  const errorMessages: Record<CampaignAudienceSyncErrorCode, string> = {
    importAlreadyRunning: t`Another import was running on the campaign server. Try again in a few minutes.`,
    importFailed: t`The campaign server could not import the addresses.`,
    importTimedOut: t`The import is taking long. Check again later.`,
    viewUnavailable: t`The People view no longer exists or is not shared with you.`,
    tooManyPeople: t`The view matches more than 100,000 people. Narrow its filters.`,
    noValidEmails: t`No one with a valid email address matched.`,
    unexpected: t`Something went wrong while filling the audience.`,
  };

  if (!isDefined(sync)) {
    if (!isNonEmptyString(lastSyncedAt)) {
      return <StyledText>—</StyledText>;
    }

    const updatedAgo = beautifyPastDateRelativeToNow(lastSyncedAt);

    return <StyledText>{t`Updated ${updatedAgo}`}</StyledText>;
  }

  const { matchedCount, queuedCount, skippedCount, importedCount } = sync;

  switch (sync.status) {
    case 'queued':
      return <StyledText>{t`Waiting for the previous import…`}</StyledText>;
    case 'collecting':
      return <StyledText>{t`Reading people… ${matchedCount}`}</StyledText>;
    case 'importing':
      return (
        <StyledText>{t`Importing ${importedCount} of ${queuedCount}…`}</StyledText>
      );
    case 'finished':
      return (
        <StyledText>
          {skippedCount > 0
            ? t`Added ${queuedCount} addresses, skipped ${skippedCount} without a valid or unique email`
            : t`Added ${queuedCount} addresses`}
        </StyledText>
      );
    case 'failed':
      return (
        <StyledText isError title={sync.errorDetail ?? undefined}>
          {errorMessages[sync.errorCode ?? 'unexpected']}
        </StyledText>
      );
  }
};
