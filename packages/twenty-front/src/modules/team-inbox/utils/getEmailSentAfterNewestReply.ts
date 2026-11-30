import { isDefined } from 'twenty-shared/utils';

import { type EmailSentToApplicant } from '@/team-inbox/types/EmailSentToApplicant';
import { getEmailSentToApplicantItem } from '@/team-inbox/utils/getEmailSentToApplicantItem';
import {
  isTeamInboxApplicantMessage,
  type TeamInboxReviewItem,
} from '@/team-inbox/utils/parseTeamInboxReviewItem';

type ReviewEntry = {
  thread: { id: string; lastMessageReceivedAt: string };
  item: TeamInboxReviewItem;
};

// Only an email after the newest reply counts, so one sent between two
// replies does not answer the newer one. The server's reply time is used
// when known, since n8n may answer before the card arrives.
export const getEmailSentAfterNewestReply = (
  entries: ReviewEntry[],
  emailsByThreadId: Map<string, EmailSentToApplicant>,
): EmailSentToApplicant | null => {
  const lookup = getEmailSentToApplicantItem(entries);
  const newestReply = entries.find(({ item }) =>
    isTeamInboxApplicantMessage(item),
  );
  const email = isDefined(lookup)
    ? emailsByThreadId.get(lookup.messageThreadId)
    : undefined;

  if (!isDefined(email) || !isDefined(newestReply)) {
    return null;
  }

  const replyReceivedAt =
    email.replyReceivedAt ?? newestReply.thread.lastMessageReceivedAt;

  return new Date(email.sentAt).getTime() > new Date(replyReceivedAt).getTime()
    ? email
    : null;
};
