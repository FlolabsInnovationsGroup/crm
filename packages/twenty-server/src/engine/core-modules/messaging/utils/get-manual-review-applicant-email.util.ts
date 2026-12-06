import { isNonEmptyString } from '@sniptt/guards';

// Same rules and regexes as parseTeamInboxReviewItem and
// parseManualReviewSubject on the front. Automation issues name a teammate,
// not an applicant, so they have none.
const REPLY_TRIAGE_SUBJECT_REGEX =
  /^\[Reply triage\]\s*([^:(]+?)\s*(?:\(([^)]*)\))?\s*:\s*(\S+@\S+)\s+-\s+(.*)$/i;

const APPLICANT_SUBJECT_REGEX =
  /^(APPROVAL NEEDED \((Form 1|orientation|booking)\)|\[Stuck applicant\])/i;

const EMAIL_REGEX = /[^\s<>()[\]"':,]+@[^\s<>()[\]"':,]+\.[a-z]{2,}/i;

const getRawApplicantEmail = (subject: string): string | null => {
  if (/^\[Reply triage\]/i.test(subject)) {
    return subject.match(REPLY_TRIAGE_SUBJECT_REGEX)?.[3] ?? null;
  }

  return APPLICANT_SUBJECT_REGEX.test(subject)
    ? (subject.match(EMAIL_REGEX)?.[0] ?? null)
    : null;
};

export const getManualReviewApplicantEmail = (
  subject: string,
): string | null => {
  const applicantEmail = getRawApplicantEmail(subject)?.trim().toLowerCase();

  return isNonEmptyString(applicantEmail) ? applicantEmail : null;
};
