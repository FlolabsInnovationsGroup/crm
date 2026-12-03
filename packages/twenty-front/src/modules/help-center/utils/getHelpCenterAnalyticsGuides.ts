import { t } from '@lingui/core/macro';

import { CRM_ANALYTICS_PATH } from '@/crm-analytics/constants/CrmAnalyticsPath';
import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterAnalyticsGuides = (): HelpCenterGuide[] => [
  {
    id: 'analytics-views',
    area: 'ANALYTICS',
    title: t`What each Analytics view shows`,
    summary: t`Analytics answers "where is everyone, and where do we lose them?".`,
    steps: [
      t`Open Analytics in the sidebar. "Last updated …" at the top right says how fresh the numbers are.`,
      t`Set the filters at the top: Dates, Track, Program, Source and Status. They apply to every view except Reports.`,
      t`Pick a view in the tabs: Overview, Funnel, Tracks & sources, Trends or Reports.`,
      t`Press "Show numbers" under a chart to see the exact figures.`,
      t`To find who needs a nudge, open Overview and look at "People to follow up".`,
      t`To share a report, open Reports, pick a weekly or monthly report and press "Download PDF".`,
    ],
    terms: [
      {
        term: t`Overview`,
        meaning: t`Active people, new applications, overall conversion, people past their stage limit and total contacts. "Where is everyone now?" counts people per stage. Also people by track, top sources and People to follow up.`,
      },
      {
        term: t`Funnel`,
        meaning: t`From new to signed: how many reach each stage, the conversion at each step, the lowest step and how long people stay in each stage.`,
      },
      {
        term: t`Tracks & sources`,
        meaning: t`The same numbers split by track and program, or by where people came from. Shows which converts best.`,
      },
      {
        term: t`Trends`,
        meaning: t`By day, week or month: new applications, active people, overall conversion, drop-off, median days in a stage and moves between stages.`,
      },
      {
        term: t`Reports`,
        meaning: t`A weekly and a monthly report, made automatically, each with Download PDF.`,
      },
    ],
    troubleshooting: [
      t`"No successful sync in the last hour. Numbers may be out of date.": tell the CRM admin.`,
      t`"Unmapped: …" or "Not mapped": stages not placed on the analytics path, including the reminder stages. Those people are not counted as active.`,
      t`A rate is empty or marked "still in progress": people need time to reach the next stage before they count.`,
      t`People imported from HubSpot count in totals, never in rates.`,
      t`"No people match these filters": press "Reset filters".`,
      t`"You do not have access to analytics.": ask an admin.`,
    ],
    pageLink: { label: t`Open Analytics`, path: CRM_ANALYTICS_PATH },
  },
];
