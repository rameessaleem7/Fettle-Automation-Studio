# Lead response and follow-up (reference build)

Demo workflow for service 01. Shows clients the shape of a real build.

- [spec.md](spec.md) – design
- [runbook.md](runbook.md) – plain-English runbook
- [workflow.json](workflow.json) – n8n export (Google Sheets + Gmail + Slack)
- [workflow-google-only.json](workflow-google-only.json) – same workflow, team alerts by email instead of Slack
- [LIVE-TEST-SETUP.md](LIVE-TEST-SETUP.md) – step-by-step live test on self-hosted n8n (Google only)
- [enquiries-sheet-template.csv](enquiries-sheet-template.csv) – headers for the Enquiries sheet
- [TESTING.md](TESTING.md) – test record and live-test checklist

## Set up

1. Create a Google Sheet called **Enquiries** with a tab `Enquiries` and headers:
   `received_at, name, email, phone, message, assigned_to, status`
2. In n8n: **Workflows → Import from file** → `workflow.json`.
3. Connect credentials on the Google Sheets, Gmail and Slack nodes.
4. Pick the sheet in both Google Sheets nodes; pick the Slack channel.
5. Change the `assigned_to` value in **Normalise enquiry** to the real person.
6. Point the website form to the Webhook node's production URL (POST JSON: `name`, `email`, `phone`, `message`).
7. Test with a sample enquiry, then activate.

> **Status: logic tested locally, live test still to do.** The workflow imports into n8n and its own steps pass (see [TESTING.md](TESTING.md)). It has not yet run against real Google, Gmail and Slack accounts. A screenshot should be added here after the live test.
