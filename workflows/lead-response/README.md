# Lead response and follow-up (reference build)

Demo workflow for service 01. Shows clients the shape of a real build.

- [spec.md](spec.md) – design
- [runbook.md](runbook.md) – plain-English runbook
- [workflow.json](workflow.json) – n8n export (draft)

## Set up

1. Create a Google Sheet called **Enquiries** with a tab `Enquiries` and headers:
   `received_at, name, email, phone, message, assigned_to, status`
2. In n8n: **Workflows → Import from file** → `workflow.json`.
3. Connect credentials on the Google Sheets, Gmail and Slack nodes.
4. Pick the sheet in both Google Sheets nodes; pick the Slack channel.
5. Change the `assigned_to` value in **Normalise enquiry** to the real person.
6. Point the website form to the Webhook node's production URL (POST JSON: `name`, `email`, `phone`, `message`).
7. Test with a sample enquiry, then activate.

> **Status: untested draft.** The JSON was written by hand and has not yet been imported into n8n. Node versions and fields may need adjusting in the n8n editor after import. A screenshot of the working flow should be added here once tested.
