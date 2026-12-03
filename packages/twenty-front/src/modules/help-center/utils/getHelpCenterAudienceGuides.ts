import { t } from '@lingui/core/macro';

import { CAMPAIGNS_PATH } from '@/campaigns/constants/CampaignsPath';
import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterAudienceGuides = (): HelpCenterGuide[] => {
  const openCampaigns = { label: t`Open Campaigns`, path: CAMPAIGNS_PATH };
  const optedOutNote = t`People who unsubscribed from any campaign list, or are blocked, are always left out.`;

  return [
    {
      id: 'audiences-from-people-view',
      area: 'AUDIENCES',
      title: t`Build an audience from a People view`,
      summary: t`Turn a filtered list of People into an audience a campaign can go to.`,
      steps: [
        t`Open People in the sidebar.`,
        t`Press Filter and add the filters you need, for example Stage is Attended and Source is LinkedIn.`,
        t`Check the list shows the right people.`,
        t`Save the filters as a view: press "Save as new view", give it a clear name, and save. If you started from another saved view, open the arrow next to "Update view" and choose "Create view" instead, so you do not change the team's view.`,
        t`Open Campaigns. In the Audiences section, press "New audience".`,
        t`Fill in "Audience name".`,
        t`Under "People from", keep "A saved People view" and pick your view in "People view".`,
        t`Press "Create audience". People are added in the background; the Subscribers column shows the progress.`,
        t`When it has finished, the audience can be picked in a campaign.`,
        t`Later, press Refresh on the audience's row to add people who now match the view. Refresh never removes anyone.`,
      ],
      warning: optedOutNote,
      troubleshooting: [
        t`Your view is not in "People view": it was not saved, or it is not shared with you. Save it as a view first.`,
        t`"No one with a valid email address matched.": the people in the view have no valid primary email.`,
        t`"The view matches N people; an audience can have up to 100,000.": add a filter to make the view smaller.`,
        t`"The People view no longer exists or is not shared with you.": the view was deleted. Make a new one and a new audience.`,
      ],
      pageLink: openCampaigns,
    },
    {
      id: 'audiences-from-csv',
      area: 'AUDIENCES',
      title: t`Build an audience from a CSV file`,
      summary: t`Upload a list of email addresses that is not in the CRM.`,
      steps: [
        t`Prepare the file. The first row needs an "email" column; a "name" column is optional. Comma or semicolon separated, up to 50,000 rows and 10 MB.`,
        t`Open Campaigns. In the Audiences section, press "New audience".`,
        t`Fill in "Audience name".`,
        t`Under "People from", pick "A CSV file", then press "Choose CSV file".`,
        t`Read the check under the button: how many addresses will be added, how many duplicates and how many invalid rows.`,
        t`Press "Create audience". People are added in the background.`,
      ],
      warning: optedOutNote,
      troubleshooting: [
        t`"The first row needs an "email" column.": rename the header of the email column to email.`,
        t`"Row N: … is not a valid email": fix or remove that row and choose the file again.`,
        t`A CSV audience has no Refresh button: upload a new file as a new audience instead.`,
      ],
      pageLink: openCampaigns,
    },
    {
      id: 'audiences-opted-out',
      area: 'AUDIENCES',
      title: t`Who is left out of an audience`,
      summary: t`Some people never get campaigns, whatever the view or file says.`,
      steps: [
        t`Anyone who unsubscribed from any campaign list is left out of every new audience.`,
        t`Anyone blocked on the campaign server is left out too.`,
        t`People without a valid, unique email address are skipped.`,
        t`The message after an import says how many were added and how many were left out.`,
        t`You do not need to remove these people yourself, and you cannot add them back.`,
      ],
      troubleshooting: [
        t`"Everyone who matched has unsubscribed from a list or is blocked.": nobody in this audience can get campaigns.`,
        t`"…people who unsubscribed could not be left out. Nothing was imported.": the campaign server is missing a permission. Ask an administrator.`,
      ],
      pageLink: openCampaigns,
    },
  ];
};
