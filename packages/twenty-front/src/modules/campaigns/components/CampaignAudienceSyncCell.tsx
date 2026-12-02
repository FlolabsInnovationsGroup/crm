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

  const matchedPeople = sync?.errorDetail ?? t`more than 100,000`;

  const errorMessages: Record<CampaignAudienceSyncErrorCode, string> = {
    importAlreadyRunning: t`Another import was running on the campaign server. Try again in a few minutes.`,
    importFailed: t`The campaign server could not import the addresses.`,
    importTimedOut: t`The import is taking long. Check again later.`,
    viewUnavailable: t`The People view no longer exists or is not shared with you.`,
    tooManyPeople: t`The view matches ${matchedPeople} people; an audience can have up to 100,000.`,
    noValidEmails: t`No one with a valid email address matched.`,
    everyoneOptedOut: t`Everyone who matched has unsubscribed from a list or is blocked.`,
    optOutCheckNotAllowed: t`The campaign server user cannot read all subscribers, so people who unsubscribed could not be left out. Nothing was imported. Ask an administrator to give its role subscribers:get_all.`,
    optOutCheckFailed: t`The campaign server's subscribers could not be checked for unsubscribes, so nothing was imported.`,
    unexpected: t`Something went wrong while filling the audience.`,
  };

  if (!isDefined(sync)) {
    if (!isNonEmptyString(lastSyncedAt)) {
      return <StyledText>—</StyledText>;
    }

    const updatedAgo = beautifyPastDateRelativeToNow(lastSyncedAt);

    return <StyledText>{t`Updated ${updatedAgo}`}</StyledText>;
  }

  const {
    matchedCount,
    queuedCount,
    skippedCount,
    optedOutCount,
    importedCount,
  } = sync;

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
          {t`Sent ${queuedCount} addresses. Left out ${optedOutCount} who unsubscribed from a list or are blocked, and ${skippedCount} without a valid or unique email.`}
        </StyledText>
      );
    case 'failed': {
      const reason = errorMessages[sync.errorCode ?? 'unexpected'];

      if (sync.listRemoved) {
        return <StyledText isError>{t`Not created: ${reason}`}</StyledText>;
      }

      if (!sync.fileSent) {
        return <StyledText isError>{reason}</StyledText>;
      }

      return (
        <StyledText isError>
          {audience.source === 'crmView'
            ? t`${reason} The list was kept and may be partly filled; use Refresh to try again.`
            : t`${reason} The list was kept and may be partly filled.`}
        </StyledText>
      );
    }
  }
};
