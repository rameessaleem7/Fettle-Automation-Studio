# Test record: Lead response and follow-up

## Stage 1 – local logic test (done, 2026-12-19)

Run on a local n8n install (version 1.123.x) with no real accounts connected. The Google Sheets, Gmail and Slack steps were replaced with stand-ins; everything else was the real node from `workflow.json`.

| # | Test | Result |
|---|---|---|
| 1 | `workflow.json` imports into n8n; all 10 nodes recognised | Pass |
| 2 | Webhook accepts a POSTed enquiry (`/webhook/fettle-enquiry`) | Pass |
| 3 | "Normalise enquiry" fills name, email, phone, message, `received_at`, `assigned_to`, `status = new` | Pass |
| 4 | Enquiry **with** email → acknowledgement step → Slack | Pass |
| 5 | Enquiry **without** email → skips acknowledgement → Slack with "please phone" warning | Pass (after fix) |
| 6 | `received_at` saved in UK time | Pass (after fix) |
| 7 | Follow-up filter, 4 sample rows: only the row still `new` after 24 h is reminded; `new` < 24 h, `contacted` and `closed` are skipped | Pass |

### Fixes made after testing
- **Missing email:** an enquiry without an email address previously still went to Gmail, which would fail and stop the Slack message. Added a "Has email?" step.
- **Timezone:** workflow timezone set to `Europe/London`.

### Google-only variant (2026-12-19)
`workflow-google-only.json` imported cleanly. Same local test with stand-ins: acknowledgement, team alert (with and without email) and 24 h reminder emails all rendered correctly, with only the overdue `new` row reminded. The "no n8n attribution" option on the Gmail nodes was not checked against a real send.

## Stage 2 – live test with real accounts (to do)

Step-by-step for self-hosted n8n with Google only: [LIVE-TEST-SETUP.md](LIVE-TEST-SETUP.md).

Needs the owner's own n8n, Google, Gmail and Slack accounts. Follow the set-up steps in [README.md](README.md), then:

- [ ] Send a test enquiry **with** your own email address (use the webhook *test* URL first)
- [ ] A row appears in the Enquiries sheet with `status = new`
- [ ] The acknowledgement email arrives
- [ ] The Slack message appears in #enquiries
- [ ] Send one **without** an email: row logged, no email, Slack shows the warning
- [ ] Follow-up: edit a test row's `received_at` to 2 days ago, run "Every hour" manually, check the Slack reminder
- [ ] Set that row to `contacted`, run again: no reminder
- [ ] Stop Slack access briefly (or use a wrong channel) to check the retry and the error alert reach a person
- [ ] Take a screenshot of the workflow canvas and add it to the README
- [ ] Activate, and point the website form at the *production* webhook URL
