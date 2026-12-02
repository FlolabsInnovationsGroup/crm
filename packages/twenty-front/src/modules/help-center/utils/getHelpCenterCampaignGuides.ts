import { t } from '@lingui/core/macro';

import { CAMPAIGNS_PATH } from '@/campaigns/constants/CampaignsPath';
import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterCampaignGuides = (): HelpCenterGuide[] => {
  const openCampaigns = { label: t`Open Campaigns`, path: CAMPAIGNS_PATH };

  return [
    {
      id: 'campaigns-create',
      area: 'CAMPAIGNS',
      title: t`Create and send a campaign`,
      summary: t`Send one email to a whole audience, from a brand's own domain.`,
      steps: [
        t`Open Campaigns in the sidebar and press "New campaign".`,
        t`Fill in "Name (for your team)". Only the team sees it.`,
        t`Pick the Brand. This sets the domain the email is sent from, and fills in the brand's default sender and reply-to mailbox.`,
        t`Fill in the Subject.`,
        t`To use a saved sender, pick it in "Saved sender". Otherwise fill in "Sender name" and "Sender address" (the part before @).`,
        t`Pick the Audience. The number in brackets is how many people it has.`,
        t`Check "Reply-to mailbox (where replies go)". Use a mailbox someone reads, today hr@flolabsinnovations.com.`,
        t`Write the Content in Markdown: # for a heading, **bold**, [link text](https://…).`,
        t`Press "Save draft". Nothing is sent yet.`,
        t`On the draft's row, press "Send test". The test goes to your own email; you can change it. Open it and check the text, the links, the sender and the footer.`,
        t`Press Start, then "Send campaign" in the dialog. The status moves to Sending, then Sent.`,
        t`While it sends, press Pause to stop for now, then Resume to continue. Press Cancel to stop it for good.`,
      ],
      terms: [
        {
          term: t`Draft`,
          meaning: t`Saved, nothing sent. Only a draft can be deleted.`,
        },
        {
          term: t`Sending, Paused`,
          meaning: t`Going out, or stopped for now. A large campaign is spread over several days by the daily sending limit.`,
        },
        {
          term: t`Sent, Cancelled`,
          meaning: t`Finished. It stays in the list as a record.`,
        },
        {
          term: t`Sent, Opens, Clicks, Bounces`,
          meaning: t`The numbers for each campaign. They refresh when you reopen the page.`,
        },
      ],
      warning: t`Start and Resume send to everyone in the audience. Cancel acts at once, with no confirmation. Start small: see "Why send in small batches".`,
      troubleshooting: [
        t`There is no "New campaign" button: you need a verified sending domain and at least one audience that has finished filling.`,
        t`"Campaigns are not set up": the campaign server is not connected. Ask an administrator.`,
        t`The brand you want is not in the list: its domain is not verified yet. See "Set up a brand sending domain".`,
        t`The test landed in spam: do not start. Check the domain's DNS records first.`,
      ],
      pageLink: openCampaigns,
    },
    {
      id: 'campaigns-promotions-vs-inbox',
      area: 'CAMPAIGNS',
      title: t`Promotions vs Inbox`,
      summary: t`Why a campaign can land in Gmail's Promotions tab, and what that means.`,
      steps: [
        t`Gmail sorts mail into tabs. Inbox (Primary) is for personal email; Promotions is for newsletters and offers.`,
        t`A campaign has an unsubscribe link and goes to many people, so Gmail often puts it in Promotions. That is not spam: people still get it.`,
        t`A one-to-one reply from the Team inbox usually lands in the Inbox.`,
        t`To check where a campaign lands, send a test to a Gmail address and look at which tab it arrives in.`,
        t`Short, plain text with one or two links and few images looks more like a personal email.`,
        t`If something must reach one person for sure (a meeting link, an agreement), send it from the Team inbox, not as a campaign.`,
      ],
      troubleshooting: [
        t`The test is in Spam, not Promotions: that is a real problem. Check the sending domain's DNS records and send fewer emails at first.`,
      ],
      pageLink: openCampaigns,
    },
    {
      id: 'campaigns-small-batches',
      area: 'CAMPAIGNS',
      title: t`Why send in small batches`,
      summary: t`A new domain has no reputation yet. Big first sends can push every email into spam.`,
      steps: [
        t`Mail providers watch each sending domain: how many emails bounce, how many people mark them as spam, how many open them.`,
        t`A new domain that suddenly sends thousands of emails looks like a spammer, even when it is not.`,
        t`Start with a small audience of people who know us, for example a few dozen.`,
        t`After it is sent, check Bounces in the campaign list and the replies in the Team inbox.`,
        t`If the numbers look fine, send to a bigger audience next time, and grow step by step.`,
        t`Keep audiences clean: an old list with many dead addresses raises Bounces and hurts the domain.`,
      ],
      troubleshooting: [
        t`Bounces are high: pause the campaign, check the audience for old or typed-wrong addresses, and tell the CRM admin.`,
      ],
      pageLink: openCampaigns,
    },
  ];
};
