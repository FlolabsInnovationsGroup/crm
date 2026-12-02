import { t } from '@lingui/core/macro';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterGettingAroundGuides = (): HelpCenterGuide[] => [
  {
    id: 'getting-around',
    area: 'GETTING_AROUND',
    title: t`The sidebar and the FloLabs tools`,
    summary: t`Where everything is, so you can find your way on day one.`,
    steps: [
      t`Look at the left sidebar. The top part holds the FloLabs tools. The Workspace part below holds the lists of records: People, Companies, Tasks and the rest.`,
      t`Notifications: replies to your mailboxes, new form submissions and tasks assigned to you.`,
      t`Team inbox: every email to and from the shared mailboxes, plus the Needs review queue. The number next to it counts your unread conversations.`,
      t`Form builder: build and publish the application and follow-up forms.`,
      t`Campaigns: send one email to a whole audience. Only people with workspace settings access see it.`,
      t`Agreements: send agreements for e-signature and follow their status. It shows once an administrator has set agreements up.`,
      t`Analytics: where every applicant is and where we lose them. Only people allowed to export data see it.`,
      t`Help: these guides. Every FloLabs page also has a "?" button next to its title that opens the guide for that page.`,
      t`To find a person or a record fast, press Search (the magnifier at the top of the sidebar) and type a name or an email.`,
      t`To open Settings, choose Settings in the switcher at the top of the sidebar, next to Home and AI. On a phone it is in the workspace menu.`,
    ],
    troubleshooting: [
      t`A tool is missing from your sidebar: you do not have the permission for it. Ask an admin.`,
      t`A page stays on "Loading…" or goes blank: reload the page. Right after an update the CRM restarts for about a minute.`,
      t`You are not sure which guide you need: type a word in the search box of this Help page, for example "stage" or "template".`,
    ],
  },
];
