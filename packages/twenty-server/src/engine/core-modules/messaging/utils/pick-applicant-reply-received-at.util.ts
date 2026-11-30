import { isNonEmptyString } from '@sniptt/guards';

// n8n triages a reply within minutes; anything older belongs to an earlier
// exchange.
export const APPLICANT_REPLY_LOOK_BACK_MS = 3 * 24 * 60 * 60 * 1000;

export type ApplicantSentMessage = {
  handle: string | null;
  receivedAt: Date;
};

// The applicant's reply that the review email was raised for: their newest
// email at or before it, within the look-back.
export const pickApplicantReplyReceivedAt = ({
  sentMessages,
  applicantEmail,
  reviewReceivedAt,
}: {
  sentMessages: ApplicantSentMessage[];
  applicantEmail: string;
  reviewReceivedAt: Date;
}): Date | null => {
  const applicant = applicantEmail.trim().toLowerCase();
  const until = reviewReceivedAt.getTime();
  const from = until - APPLICANT_REPLY_LOOK_BACK_MS;

  const newest = sentMessages
    .filter(
      ({ handle, receivedAt }) =>
        isNonEmptyString(handle) &&
        handle.trim().toLowerCase() === applicant &&
        receivedAt.getTime() >= from &&
        receivedAt.getTime() <= until,
    )
    .sort(
      (first, second) =>
        second.receivedAt.getTime() - first.receivedAt.getTime(),
    )[0];

  return newest?.receivedAt ?? null;
};
