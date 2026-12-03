import { t } from '@lingui/core/macro';
import { AppPath, SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

const FIRST_NAME_VARIABLE = '{{firstName}}';

export const getHelpCenterTeamInboxGuides = (): HelpCenterGuide[] => {
  const openTeamInbox = { label: t`Open Team inbox`, path: AppPath.TeamInbox };

  return [
    {
      id: 'team-inbox-read-and-reply',
      area: 'TEAM_INBOX',
      title: t`Read and reply to an email`,
      summary: t`Answer applicants from the CRM, so the whole team sees the reply and it stays linked to the person.`,
      steps: [
        t`Open Team inbox in the sidebar.`,
        t`To see one mailbox only, click the "All mailboxes" chip at the top of the list and pick the mailbox.`,
        t`To find a conversation, type a name, an email address or a subject in "Search name, email or subject".`,
        t`Click a conversation. It opens on the right, with the person's stage, forms and details in the right column.`,
        t`Press Reply, or Reply all when other people are copied.`,
        t`Write your answer. Use "Cc/Bcc · Subject" to copy people or change the subject, and the paperclip ("Attach files") to add files.`,
        t`Press Send, or Ctrl + Enter. The reply goes out from the mailbox shown next to "from", in the same email thread.`,
        t`When the conversation needs nothing more, press Close at the top. It moves to the Closed tab.`,
      ],
      terms: [
        {
          term: t`Mark unread`,
          meaning: t`Puts the conversation back in your Unread tab.`,
        },
        {
          term: t`More actions`,
          meaning: t`The ⋮ button. "Open in side panel" opens the conversation next to the page you are on.`,
        },
        {
          term: t`Move stage`,
          meaning: t`In the right column. Changes the person's stage without leaving the inbox.`,
        },
        {
          term: t`Open profile`,
          meaning: t`Opens the person's record.`,
        },
      ],
      troubleshooting: [
        t`The right column says "Not a person in the CRM yet.": nobody in People has this email address. Add the person before you move a stage.`,
        t`You cannot send from hr@: an admin must switch you on for that mailbox under Settings > Members > Mailboxes.`,
        t`You answered from Gmail or Outlook: the reply is not linked to a Needs review card. Press Done on the card yourself.`,
        t`A closed conversation came back to All: the applicant wrote again. That is expected.`,
      ],
      pageLink: openTeamInbox,
    },
    {
      id: 'team-inbox-tabs',
      area: 'TEAM_INBOX',
      title: t`The inbox tabs`,
      summary: t`What each tab along the top of the Team inbox shows.`,
      steps: [
        t`Open Team inbox in the sidebar.`,
        t`Click a tab at the top to change what the list shows. The search box and the mailbox chip work in every tab.`,
        t`In Unread, press "Mark all as read" to clear the tab. Read and unread are kept per teammate.`,
        t`In Closed, open a conversation and press Reopen to bring it back to All.`,
      ],
      terms: [
        {
          term: t`All`,
          meaning: t`Every open conversation, newest first.`,
        },
        {
          term: t`Unread`,
          meaning: t`Conversations you have not opened yet.`,
        },
        {
          term: t`Received`,
          meaning: t`Conversations with at least one email received from outside.`,
        },
        {
          term: t`Sent`,
          meaning: t`Conversations with at least one email we sent.`,
        },
        {
          term: t`Closed`,
          meaning: t`Conversations someone closed. A new email from outside reopens them.`,
        },
        {
          term: t`System`,
          meaning: t`Reports from the n8n automations (subjects starting with "[n8n]"): daily summaries, warnings and recovery checks. Read only.`,
        },
        {
          term: t`Needs review`,
          meaning: t`The queue of things a person must handle. See the Needs review guides.`,
        },
      ],
      troubleshooting: [
        t`A conversation is not where you expect: check the mailbox chip. It may be set to one mailbox.`,
        t`The System tab shows a warning: tell the automation owner.`,
      ],
      pageLink: openTeamInbox,
    },
    {
      id: 'team-inbox-reply-with-template',
      area: 'TEAM_INBOX',
      title: t`Reply with a template`,
      summary: t`Use a ready-made answer instead of typing it again.`,
      steps: [
        t`Open the conversation and press Reply.`,
        t`Press "Insert template" in the reply box.`,
        t`Type part of the template name in "Search templates" and pick it.`,
        t`The template replaces the text in the box. ${FIRST_NAME_VARIABLE} becomes the person's first name, or "there" when no name is known. The mailbox signature stays under it.`,
        t`Read the text, change what you need, then press Send.`,
        t`To add or edit a template, open Email Templates in the Workspace part of the sidebar. Each template has a Name, a Subject and a Body.`,
      ],
      troubleshooting: [
        t`The greeting says "there" instead of a name: the sender has no name in the email. Write the name by hand before sending.`,
        t`A template is missing from the list: the reply box loads only the first 200 templates by name. Filters on the Email Templates list do not change it. Tell the CRM admin.`,
      ],
      pageLink: openTeamInbox,
    },
    {
      id: 'team-inbox-mailbox-signature',
      area: 'TEAM_INBOX',
      title: t`Set a mailbox signature`,
      summary: t`The text added under every reply sent from a mailbox in the Team inbox. Admins only.`,
      steps: [
        t`In the switcher at the top of the sidebar, choose Settings, then Members.`,
        t`Click the Mailboxes tab.`,
        t`Find the mailbox, for example hr@flolabsinnovations.com.`,
        t`Type the signature in the Signature box. It is plain text; line breaks are kept.`,
        t`Click outside the box. The signature is saved.`,
        t`In the same place, switch on the teammates who may send from this mailbox. Its owner always can.`,
      ],
      troubleshooting: [
        t`"A signature can have at most 2000 characters.": shorten it.`,
        t`"Could not save the signature": try again.`,
        t`The signature does not show in a reply: it is added when the reply box opens. Close the reply and press Reply again.`,
        t`You do not see the Mailboxes tab: you are not an admin.`,
      ],
      pageLink: {
        label: t`Open Members settings`,
        path: getSettingsPath(SettingsPath.WorkspaceMembersPage),
      },
    },
    {
      id: 'team-inbox-all-emails',
      area: 'TEAM_INBOX',
      title: t`See all emails with an applicant`,
      summary: t`Reminders often start a new thread. This shows every email with one applicant in one list.`,
      steps: [
        t`Open Team inbox, then the Needs review tab.`,
        t`Press Reply (or "Reply with template") on the applicant's card. Their conversation opens. Clicking the name instead opens the automation's review email in the side panel.`,
        t`At the top of the conversation, press "All emails with <first name>". If a reply box is open, close it first.`,
        t`Scroll through every email we sent and received, oldest first. Long histories start folded behind "Show N earlier messages".`,
        t`Press Reply to answer the applicant's newest email. The reply marks the card done as usual.`,
        t`Press "This conversation" to go back to the single thread. "Their conversations:" lists each thread with this applicant.`,
      ],
      troubleshooting: [
        t`The switch is greyed out: close the reply you are writing first.`,
        t`"Showing the latest 200 emails": older emails are in the person's Emails tab.`,
        t`The switch is missing: it only shows for a conversation opened with Reply on a Needs review card.`,
      ],
      pageLink: openTeamInbox,
    },
  ];
};
