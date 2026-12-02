import { getTeamInboxReviewAdvice } from '@/team-inbox/utils/getTeamInboxReviewAdvice';
import { parseTeamInboxReviewItem } from '@/team-inbox/utils/parseTeamInboxReviewItem';

describe('getTeamInboxReviewAdvice', () => {
  it('tells HR to pick the interviewer pair on a booking approval', () => {
    const item = parseTeamInboxReviewItem(
      'APPROVAL NEEDED (booking): send "Second meeting" to ada@gmail.com',
      '',
    );

    expect(getTeamInboxReviewAdvice(item)).toBe(
      'Open the approval page, pick the interviewer pair, then send the booking email. Nothing is sent until you press Submit.',
    );
  });
});
