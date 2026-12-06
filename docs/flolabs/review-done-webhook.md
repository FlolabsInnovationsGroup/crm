# Needs review: tell n8n when a card is done

When someone presses **Done** on a Needs review card in the Team inbox, or **Mark all as done**, the CRM server tells n8n, so n8n can end that applicant's reminder pause. Undo sends nothing.

## What n8n receives

One request per card email marked done:

```
POST <FLOLABS_REVIEW_DONE_WEBHOOK_URL>
X-FloLabs-Secret: <FLOLABS_REVIEW_DONE_WEBHOOK_SECRET>
Content-Type: application/json

{"applicantEmail": "applicant@example.com", "doneAt": "2026-12-06T09:30:00.000Z", "doneBy": "Firstname Lastname"}
```

- `applicantEmail`: the applicant named in the card's subject, in lower case. Reply triage, stuck applicant and approval cards have one. Automation issues name a teammate, so they send nothing.
- `doneAt`: the time the CRM saved the Done, in UTC (see grouped cards below). It stays the same on every retry.
- `doneBy`: the name of the teammate who pressed Done (their login email if they have no name).
- n8n must answer 200. A timeout, 408, 429 or 5xx is retried twice (after 2 s, then 8 s; 10 s timeout each). Any other answer, such as 403 for a wrong secret, is not retried. Redirects are refused, so the secret only goes to the configured URL.
- The Done never waits for n8n and never fails because of it. A request that still fails is written to the server log as a warning, without the URL or the secret.
- A card that groups several emails sends one request per email, all with the same `doneAt`: for 15 s after the first saved Done for an applicant, the server reuses that `doneAt`. n8n's existing dedup on `applicantEmail` + `doneAt` then treats them as one. Pressing Done again for that applicant after 15 s sends a new `doneAt`.

## Setup (once, by an admin)

Add both settings to the CRM server's env (never in chat or a screenshot), then restart the server:

- `FLOLABS_REVIEW_DONE_WEBHOOK_URL` = the n8n webhook URL, for example `https://<n8n host>/webhook/<path>`
- `FLOLABS_REVIEW_DONE_WEBHOOK_SECRET` = the shared secret n8n checks

If either one is missing or empty, the feature is off and nothing is sent or logged.
