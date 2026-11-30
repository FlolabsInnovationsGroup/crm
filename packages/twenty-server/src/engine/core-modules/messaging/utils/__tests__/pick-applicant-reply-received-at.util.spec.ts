import { pickApplicantReplyReceivedAt } from 'src/engine/core-modules/messaging/utils/pick-applicant-reply-received-at.util';

const REVIEW_RECEIVED_AT = new Date('2026-11-30T17:24:30Z');

const sent = (handle: string | null, receivedAt: string) => ({
  handle,
  receivedAt: new Date(receivedAt),
});

const pick = (sentMessages: ReturnType<typeof sent>[]) =>
  pickApplicantReplyReceivedAt({
    sentMessages,
    applicantEmail: ' Ada@X.com ',
    reviewReceivedAt: REVIEW_RECEIVED_AT,
  });

describe('pickApplicantReplyReceivedAt', () => {
  it('matches the applicant address exactly, ignoring case', () => {
    expect(
      pick([
        sent('nada@x.com', '2026-11-30T17:20:00Z'),
        sent('ADA@x.com', '2026-11-30T17:09:00Z'),
      ]),
    ).toEqual(new Date('2026-11-30T17:09:00Z'));
  });

  it('takes the newest reply at or before the review email', () => {
    expect(
      pick([
        sent('ada@x.com', '2026-11-29T08:00:00Z'),
        sent('ada@x.com', '2026-11-30T17:09:00Z'),
        sent('ada@x.com', '2026-11-30T17:24:30Z'),
        sent('ada@x.com', '2026-11-30T18:00:00Z'),
      ]),
    ).toEqual(new Date('2026-11-30T17:24:30Z'));
  });

  it('does not look back more than three days', () => {
    expect(pick([sent('ada@x.com', '2026-11-27T17:24:00Z')])).toBeNull();
    expect(pick([sent('ada@x.com', '2026-11-27T17:24:30Z')])).toEqual(
      new Date('2026-11-27T17:24:30Z'),
    );
  });

  it('finds nothing without a matching reply', () => {
    expect(pick([sent(null, '2026-11-30T17:09:00Z')])).toBeNull();
    expect(pick([])).toBeNull();
  });
});
