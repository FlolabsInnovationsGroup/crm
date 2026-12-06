import { getManualReviewApplicantEmail } from 'src/engine/core-modules/messaging/utils/get-manual-review-applicant-email.util';

describe('getManualReviewApplicantEmail', () => {
  it.each([
    [
      '[Reply triage] question (CONTACTED already sent): Ada@Example.com - Re: Internship',
      'ada@example.com',
    ],
    ['[Reply triage] unsubscribe: ada@example.com - Re: Hi', 'ada@example.com'],
    ['[Reply triage] question: ada@example.com - ', 'ada@example.com'],
    [
      '[Reply triage] question: ada@example.com - Re: A - B - C',
      'ada@example.com',
    ],
    ['[Stuck applicant] ada@example.com waited 3 days', 'ada@example.com'],
    ['APPROVAL NEEDED (Form 1) for ada@example.com', 'ada@example.com'],
    ['APPROVAL NEEDED (orientation): <ada@example.com>', 'ada@example.com'],
    ['APPROVAL NEEDED (booking) ada@example.com', 'ada@example.com'],
  ])('reads the applicant from "%s"', (subject, expected) => {
    expect(getManualReviewApplicantEmail(subject)).toBe(expected);
  });

  it.each([
    '[n8n] Recruitment automation needs attention: mohamed@flolabs.test',
    '[n8n] Email SENT but CRM not updated for ada@example.com',
    '[n8n] CRM application not queued ada@example.com',
    'Re: Internship ada@example.com',
    '[Reply triage] malformed subject',
    '[Reply triage] question: ada@example.com',
    ' [Reply triage] question: ada@example.com - Re: Internship',
    ' [Stuck applicant] ada@example.com',
    'APPROVAL NEEDED (Form 1) without an email',
    '',
  ])('has no applicant for "%s"', (subject) => {
    expect(getManualReviewApplicantEmail(subject)).toBeNull();
  });
});
