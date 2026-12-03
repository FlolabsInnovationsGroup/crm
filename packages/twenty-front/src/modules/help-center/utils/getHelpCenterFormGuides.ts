import { t } from '@lingui/core/macro';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { type HelpCenterGuide } from '@/help-center/types/HelpCenterGuide';

export const getHelpCenterFormGuides = (): HelpCenterGuide[] => {
  const openFormBuilder = {
    label: t`Open Form builder`,
    path: getAppPath(AppPath.FormBuilder, { formId: null }),
  };
  const liveFormWarning = t`Never delete, edit or unpublish a live application form without approval. FloLabs websites, emails and automations depend on it, and unpublishing breaks every website that embeds it. Try changes on a new draft form first.`;

  return [
    {
      id: 'forms-build',
      area: 'FORMS',
      title: t`Build a form`,
      summary: t`The Form builder makes application and follow-up forms. Every answer lands on the person.`,
      steps: [
        t`Open Form builder in the sidebar. The left column lists the forms: a green dot is published, a grey dot is a draft.`,
        t`Press "New form", then type the form name at the top. The name stays internal.`,
        t`In the Fields tab, click a field type under "Add a field", for example Short text, Email or Single choice.`,
        t`Click the new question to edit it: Question, Help text, Required and the options. "Show only when…" and "Make required when…" are in the question's own settings too.`,
        t`Under "Save the answer to", pick the person field the answer fills, or "Only the submission (no person field)".`,
        t`Use the other tabs as needed: Logic (Calculations, Endings, and After submit: update the person, create a task, email the team or reply to the person), Design (themes, colors, logo), Code (your own HTML for the form), Settings (title, introduction, message or redirect after submitting), Responses (answers and Export CSV).`,
        t`Check the Live preview on the right, in Desktop and Phone.`,
        t`Press Save. A new form stays a draft until you publish it. On a published form, Save puts the change live at once.`,
      ],
      warning: liveFormWarning,
      troubleshooting: [
        t`"The form can't be saved: …": the message names the question to fix. The preview shows "Needs a fix before saving" too.`,
        t`"You have unsaved changes. Leave without saving?": press Cancel, then Save.`,
        t`An answer did not reach the person: check "Save the answer to" on that question.`,
      ],
      pageLink: openFormBuilder,
    },
    {
      id: 'forms-publish-and-embed',
      area: 'FORMS',
      title: t`Publish and embed a form`,
      summary: t`Put a form online and on a website.`,
      steps: [
        t`Open the form in Form builder and press Save.`,
        t`Press Publish at the top right. The status changes from Draft to Published.`,
        t`Open the Share tab.`,
        t`"Direct link": press Copy and share it anywhere.`,
        t`"Embed on a website (recommended)": press Copy and paste the code where the form should appear. It resizes itself and passes UTM parameters.`,
        t`"Embed with an iframe": only for site builders that accept nothing else. Set the height yourself.`,
        t`Press Unpublish to take a form offline again.`,
      ],
      warning: liveFormWarning,
      troubleshooting: [
        t`The link shows "Form not available": the form is a draft. Press Publish.`,
        t`Visitors see an old version: you have unsaved changes. Press Save.`,
        t`A submission did not create a new person: a person with that email already exists, so it was updated instead.`,
      ],
      pageLink: openFormBuilder,
    },
    {
      id: 'forms-time-zone-question',
      area: 'FORMS',
      title: t`Add the time zone question`,
      summary: t`The booking approval card shows the applicant's time zone only when the person's Time zone field is filled. A form question fills it.`,
      steps: [
        t`Check with an admin that People has a Time zone field (Settings > Data model > People).`,
        t`Build the question on a new test form: in Form builder press "New form", then under "Add a field" add a Single choice (or Short text) question, for example "What is your time zone?". Under "Save the answer to", pick the Time zone person field.`,
        t`Publish the test form. Never link it from any website. Drafts and the Live preview cannot take a submission.`,
        t`Open its Direct link (Share tab) and submit it once with a +crmtest address, such as yourname+crmtest@gmail.com.`,
        t`Open the test person in People and check that Time zone is filled.`,
        t`Only after approval, add the same question to the live application form, then press Save. On a published form, Save puts the change live at once.`,
        t`Unpublish the test form afterwards.`,
      ],
      warning: liveFormWarning,
      troubleshooting: [
        t`Time zone is not in the "Save the answer to" list: the field does not exist on People yet. Ask an admin to add it.`,
        t`The card still shows no time zone: the applicant applied before the question existed, or left it empty.`,
      ],
      pageLink: openFormBuilder,
    },
  ];
};
