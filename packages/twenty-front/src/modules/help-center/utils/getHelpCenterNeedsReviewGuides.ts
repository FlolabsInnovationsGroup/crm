import { t } from '@lingui/core/macro';
import { AppPath } from 'twenty-shared/types';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterNeedsReviewGuides = (): HelpCenterGuide[] => {
  const openTeamInbox = { label: t`Open Team inbox`, path: AppPath.TeamInbox };

  return [
    {
      id: 'needs-review-cards',
      area: 'NEEDS_REVIEW',
      title: t`Handle a Needs review card`,
      summary: t`Needs review lists what the automation could not finish alone. Each card is one applicant.`,
      steps: [
        t`Open Team inbox and click the Needs review tab.`,
        t`Pick a section at the top: All, Questions, Not interested, Approvals or Automation issues. The numbers count applicants.`,
        t`Read the card: name, stage, position and age at the top, the reason badge on the right, the applicant's email (with a copy button) and their message.`,
        t`Read "What to do" on the card. It says the next step for this kind of card.`,
        t`Press Reply to open the applicant's conversation, then Reply in it to write. "Reply with template", shown when a template is suggested, opens the conversation with the reply box ready and the template inserted.`,
        t`Send the reply. Sending marks the card done and saves the question and answer in Manual review answers.`,
        t`If you handled it another way (by phone, from Gmail, or nothing was needed), press Done on the card.`,
      ],
      terms: [
        {
          term: t`Question`,
          meaning: t`The applicant asked something. Answer with the matching template.`,
        },
        {
          term: t`Not interested`,
          meaning: t`They want to stop. Set the lead status to Not interested and send the "Not Interested" template.`,
        },
        {
          term: t`Stuck`,
          meaning: t`They asked a question, got no answer and were moved to No answer. Reply, then set the right stage.`,
        },
        {
          term: t`Form 1 approval, Orientation approval, Booking approval`,
          meaning: t`The automation needs a decision before it sends the next email. See "Approve Form 1, orientation and booking".`,
        },
        {
          term: t`Automation issue`,
          meaning: t`A step failed. "What to do" says what is left to do by hand; "Open profile" opens the person.`,
        },
        {
          term: t`+ N earlier items`,
          meaning: t`The same applicant had more than one item. They are marked done together with the card.`,
        },
      ],
      troubleshooting: [
        t`You replied from Gmail and the card is still open: only replies sent from a card close it. Press Done.`,
        t`"The text of this earlier email was not saved.": open the email in the hr@ mailbox to read it.`,
        t`You pressed Done by mistake: open the Done section and press Undo on the card.`,
        t`An applicant got a reminder after replying: the reminders check the stage, not the reply. Tell the automation owner.`,
      ],
      pageLink: openTeamInbox,
    },
    {
      id: 'needs-review-approvals',
      area: 'NEEDS_REVIEW',
      title: t`Approve Form 1, orientation and booking`,
      summary: t`Approval cards wait for a person to decide before n8n sends the next email.`,
      steps: [
        t`Open Team inbox, then Needs review, then the Approvals section.`,
        t`Read "Before you approve": what they applied for, where they live and their time zone, when the person has them.`,
        t`Form 1 approval: press "Review and send". On the approval page, choose whether to send the Before Meeting email.`,
        t`Orientation approval: press "Choose date and send". On the approval page, pick the date, time and Zoom link.`,
        t`Booking approval: press "Review and send". On the approval page, pick the interviewer pair, then send the booking email.`,
        t`Nothing is sent until you press Submit on the approval page.`,
        t`Come back to the card and press Done.`,
      ],
      troubleshooting: [
        t`The button says "Open the email" instead: the approval email has no approval link. Open it and follow what it says.`,
        t`"Before you approve" is missing a line, such as the time zone: the person has no value in that field.`,
        t`An approval card never moves to "Emailed since": approvals wait for their button, not for an email.`,
        t`A card has a reply and an approval: the approval keeps its own button. Use it, then press Done.`,
      ],
      pageLink: openTeamInbox,
    },
    {
      id: 'needs-review-emailed-since',
      area: 'NEEDS_REVIEW',
      title: t`Clear the Emailed since section`,
      summary: t`Emailed since holds cards whose applicant already got an email from us after their newest reply.`,
      steps: [
        t`Open Team inbox, then Needs review, then "Emailed since".`,
        t`On each card, read the "emailed them" block: who wrote, when, the subject and the first line.`,
        t`If that email answers them, press Done on the card.`,
        t`When you have checked them all, press "Mark all as done".`,
        t`Confirm in the dialog. A message shows "Marked X of N as done".`,
      ],
      warning: t`Automated emails count as "emailed since" too. Check that no question is still unanswered before you press "Mark all as done".`,
      troubleshooting: [
        t`"Marked X of N" with X smaller than N: some cards could not be saved. Press "Mark all as done" again or use Done on each.`,
        t`"Could not check the emails sent to applicants": try again later. "Mark all as done" is hidden until the check works.`,
      ],
      pageLink: openTeamInbox,
    },
    {
      id: 'needs-review-done-and-list',
      area: 'NEEDS_REVIEW',
      title: t`Done, Undo and the List view`,
      summary: t`See what was closed, undo a mistake, and switch between cards and a compact list.`,
      steps: [
        t`Open Team inbox, then Needs review.`,
        t`Click Done to see the cards closed recently. Pick the period (Today, Last 7 days or Last 30 days).`,
        t`Press Undo on a card to put it back in the queue.`,
        t`Press "Export CSV" to download the closed cards of that period.`,
        t`Use Cards or List in the toolbar. A List row has the name (opens the email), one "Review and send" when an approval has a link, Reply and Done or Undo. For "Open profile", "What to do", "Before you approve" or an approval without a link, switch to Cards.`,
        t`Use "Newest first" or "Oldest first", and "Jump to oldest" or "Jump to newest" to move through a long queue. Your choices are remembered in this browser.`,
        t`A conversation opened from a card has "Back to Needs review" and Done at the top.`,
        t`Click "Open Manual review answers" under the title to see every question and the answer we sent.`,
      ],
      troubleshooting: [
        t`"Nothing marked done in this period.": pick a longer period.`,
        t`"Could not load every review email." with a Retry button: press Retry.`,
      ],
      pageLink: openTeamInbox,
    },
  ];
};
