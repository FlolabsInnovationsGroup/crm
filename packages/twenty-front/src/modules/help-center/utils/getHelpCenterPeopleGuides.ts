import { t } from '@lingui/core/macro';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';
import { CoreObjectNamePlural } from '@/object-metadata/types/CoreObjectNamePlural';

export const getHelpCenterPeopleGuides = (): HelpCenterGuide[] => {
  const openPeople = {
    label: t`Open People`,
    path: getAppPath(AppPath.RecordIndexPage, {
      objectNamePlural: CoreObjectNamePlural.Person,
    }),
  };

  return [
    {
      id: 'people-applicant-journey',
      area: 'PEOPLE',
      title: t`Stages: the applicant journey`,
      summary: t`Each applicant is one person record. Their Stage tells everyone where they are.`,
      steps: [
        t`Stages in order: New, Contacted, Before meeting, Saturday meeting (the orientation), Attended, Second meeting, Agreement sent, then Signed (paid or non paid). Interested sits outside this path: follow-up forms set it.`,
        t`People can leave the path as No answer, Not interested or Rejected by us.`,
        t`Reminder stages, such as "Reminder after contacted", are set by the automations. Leave them alone.`,
        t`To move a stage from the Team inbox: open the conversation, press "Move stage" in the right column and pick the stage.`,
        t`To move a stage from People: open the person and change the Stage field.`,
      ],
      warning: t`Change a stage by hand only to correct a mistake. The automations react to stage changes and may send an email.`,
      troubleshooting: [
        t`"Could not move the stage. Please try again.": reload the page and try again.`,
        t`Analytics shows "Unmapped: …" for a person: their stage is not placed on the analytics path. Reminder stages show this way too, which is expected.`,
      ],
      pageLink: openPeople,
    },
    {
      id: 'people-profile',
      area: 'PEOPLE',
      title: t`The person page`,
      summary: t`Everything about one applicant: details, emails, forms, files and payments.`,
      steps: [
        t`Open People in the sidebar, or use Search, and click the person's name.`,
        t`On the left, Fields: contact details, Stage, Lead Status, Source, Application Date, Last Contacted, payment and meeting fields.`,
        t`On the right, the tabs: Timeline (everything that happened), Forms (which forms they answered, with the answers), Tasks, Notes, Files (signed agreements land here), Emails, Calendar and, where it is switched on, Conversations.`,
        t`Under the fields, the related lists: Applications, Form submissions, Payments, Calendly bookings, Manual review answers and Agreement requests.`,
        t`To filter People, use Filter (for example Stage or Source) and Sort. To keep a filter for the team, save it as a view.`,
      ],
      troubleshooting: [
        t`Two records for the same person: tell the CRM admin before merging. Forms, payments and bookings are linked by email.`,
        t`You do not see the payment fields: they are limited to admins.`,
      ],
      pageLink: openPeople,
    },
    {
      id: 'people-calendly-meetings',
      area: 'PEOPLE',
      title: t`Calendly meetings`,
      summary: t`Bookings come from Calendly by themselves and fill the person's meeting fields.`,
      steps: [
        t`Open the person. The meeting fields are First meeting, Meeting booked at, Days to meeting and Days to booking.`,
        t`Scroll to the Calendly bookings list to see each booking with its status, event type and account.`,
        t`To find bookings that match nobody, open Calendly bookings in the sidebar and filter Person is empty.`,
        t`Open such a booking and set its Person. The person's meeting fields update.`,
      ],
      troubleshooting: [
        t`A booking is not linked: the email used in Calendly matches no person. Link it by hand.`,
        t`Days to booking is empty: the meeting was booked before the Application Date.`,
      ],
      pageLink: openPeople,
    },
    {
      id: 'people-payments',
      area: 'PEOPLE',
      title: t`Payments`,
      summary: t`Stripe payments land in the CRM by themselves. Admins only.`,
      steps: [
        t`Open Payments in the sidebar. Each Stripe payment is one record: amount, refunds, date, payer email, status and dispute.`,
        t`On the person, set Payment plan, Agreed amount and Payment agreement notes by hand.`,
        t`The CRM fills Payment status, Paid so far, Remaining, Payments made, First payment and Last payment.`,
        t`To find unmatched payments, filter Payments by Person is empty. Open one and set its Person; the person's totals update.`,
        t`To see who still owes, filter People by Payment status = Paying in installments and sort by Remaining.`,
      ],
      troubleshooting: [
        t`A refund or a lost dispute lowers Paid so far. An open dispute changes nothing until it closes.`,
        t`You do not see Payments: they are limited to admins.`,
      ],
      pageLink: openPeople,
    },
  ];
};
