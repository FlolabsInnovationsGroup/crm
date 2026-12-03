import { t } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterSendingDomainGuides = (): HelpCenterGuide[] => [
  {
    id: 'sending-domain-setup',
    area: 'SENDING_DOMAINS',
    title: t`Set up a brand sending domain`,
    summary: t`Each brand sends campaigns from its own domain, for example hr@yourbrand.com. Set it up once per brand.`,
    steps: [
      t`The same steps are shown at the top of Settings > Sending domains.`,
      t`Add the domain: open Settings > Sending domains, type the brand's domain under "Add a domain" and press "Add domain". Its DNS records appear in a few seconds.`,
      t`Open the DNS settings at Dynadot: sign in, go to My Domains > Manage Domains, tick the domain, then choose Action > DNS Settings.`,
      t`Add each record marked Not found as a TXT row. Copy the Name and Value from the CRM table with the copy buttons.`,
      t`If the record's Name is @ (the domain itself), add the TXT row under Domain Record and leave the host out. Otherwise add it under Subdomain Record, with the Name in the Subdomain field.`,
      t`If the domain already has an SPF record (a TXT value starting with v=spf1), edit it and replace its value with the Value shown in the CRM table. That value keeps the existing entries. Never add a second SPF record.`,
      t`If people already send everyday email from the domain (Google Workspace, Microsoft 365) and it has no SPF record, ask an administrator before adding the SPF row.`,
      t`Change nothing else, then press Save Settings.`,
      t`Back in the CRM, press "Check DNS" at the top of the page. Repeat until the domain says Verified and every record says Found. DNS changes can take up to an hour.`,
      t`Add a sender: in the Senders section, fill in "Sender name" (<Brand> HR), "Sender address" (hr@ the brand's domain) and "Reply-to mailbox" (a mailbox someone reads, today hr@flolabsinnovations.com). Press "Add sender".`,
      t`Set the brand: in "Brand for <domain>", fill in "Brand name" and the footer with the postal address and why people get these emails. The postal address is required by CAN-SPAM. Pick the "Default sender" and "Default reply-to mailbox", then press "Save brand".`,
      t`Send a test: on the Campaigns page, create a campaign with this brand, press "Send test" on its row and check the email. Then start with a small audience from the Audiences section on the Campaigns page.`,
    ],
    terms: [
      {
        term: t`Preparing`,
        meaning: t`The signing key is being created. Check again in a few seconds.`,
      },
      {
        term: t`Waiting for DNS`,
        meaning: t`Some records are not found yet. Add them at Dynadot, then press "Check DNS".`,
      },
      {
        term: t`Verified`,
        meaning: t`Ready. Signing starts within a few minutes, then campaigns can send from this domain.`,
      },
    ],
    warning: t`Only edit the TXT records this page lists. Changing other DNS records, such as MX, can stop the brand's normal email.`,
    troubleshooting: [
      t`The page says the domain "already has an SPF record": edit that record with the value from the table instead of adding a second one, which would break both.`,
      t`Still Waiting for DNS after an hour: compare the Name and Value at Dynadot with the table, character by character.`,
      t`A sender shows "Reply-to cannot receive mail": the reply-to address has no mailbox. Pick one that receives mail.`,
      t`"Not set up on this server": the campaigns mail server is not connected. Ask an administrator.`,
    ],
    pageLink: {
      label: t`Open Sending domains`,
      path: getSettingsPath(SettingsPath.SendingDomains),
    },
  },
];
