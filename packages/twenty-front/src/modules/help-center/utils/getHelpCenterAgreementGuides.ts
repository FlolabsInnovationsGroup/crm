import { t } from '@lingui/core/macro';

import { AGREEMENTS_PATH } from '@/agreements/constants/AgreementsPath';
import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterAgreementGuides = (): HelpCenterGuide[] => {
  const openAgreements = { label: t`Open Agreements`, path: AGREEMENTS_PATH };

  return [
    {
      id: 'agreements-send',
      area: 'AGREEMENTS',
      title: t`Send an agreement`,
      summary: t`Send agreements for e-signature. The intern signs first, then FloLabs.`,
      steps: [
        t`Open Agreements in the sidebar.`,
        t`Under Person, search by name or email and pick the intern. Press Change to pick someone else.`,
        t`Under Documents, tick up to 5 templates. They are signed together.`,
        t`Read each preview: the person's details are filled in. The text cannot be changed once sent.`,
        t`Press "Send for signature", then "Send for signature" again in the dialog.`,
        t`The intern gets a signing link by email from hr@. The agreement appears under "Recent agreements".`,
        t`To write or change the documents themselves, open Agreement templates in the sidebar. Untick "In use" to retire a template without deleting it.`,
      ],
      troubleshooting: [
        t`"Still empty: …": the template needs a detail the person lacks. Fill it in on the person, then come back.`,
        t`"This person has no email address yet.": add their email on the person first.`,
        t`"The agreement is ready, but the email … failed.": press "Resend email" on its row.`,
        t`"No templates in use yet.": add one under Agreement templates.`,
        t`"Agreements are not set up": an administrator needs to run the agreement setup first.`,
      ],
      pageLink: openAgreements,
    },
    {
      id: 'agreements-follow-status',
      area: 'AGREEMENTS',
      title: t`Follow an agreement until it is signed`,
      summary: t`Where an agreement is, the countersign email to hr@, and where the signed copy ends up.`,
      steps: [
        t`Open Agreements and find the row under "Recent agreements". The Status column says where it is.`,
        t`When the intern has signed, hr@ gets an email "Countersign: <name> signed <document>" with the FloLabs signing link. Open it and sign for FloLabs.`,
        t`When both have signed, the signed PDFs ("Signed - …") and the "Signing certificate" are attached to the person. Open the person, then the Files tab.`,
        t`The intern is emailed a signed copy with the certificate.`,
        t`Statuses update by themselves within seconds. Press "Check status" on a row to ask the signing site again.`,
        t`Press "Resend email" on a waiting row to send the signing link again to whoever must sign next.`,
      ],
      terms: [
        {
          term: t`Waiting for the intern`,
          meaning: t`Sent; the intern has not signed yet.`,
        },
        {
          term: t`Waiting for FloLabs`,
          meaning: t`The intern signed. FloLabs must countersign from the email to hr@.`,
        },
        {
          term: t`Signed`,
          meaning: t`Both signed. The signed files are on the person.`,
        },
        {
          term: t`Declined`,
          meaning: t`The intern refused to sign. Talk to them and send a new agreement if needed.`,
        },
        {
          term: t`Cancelled`,
          meaning: t`The document was cancelled in the signing site. Send a new one if needed.`,
        },
      ],
      troubleshooting: [
        t`The countersign email is not in the Team inbox: search hr@ for "Countersign", or press "Resend email" on the row.`,
        t`Signed, but no files on the person: wait a minute and reload. If they are still missing, tell the CRM admin.`,
        t`Agreement requests in the sidebar keeps the full record of every agreement ever sent.`,
      ],
      pageLink: openAgreements,
    },
  ];
};
