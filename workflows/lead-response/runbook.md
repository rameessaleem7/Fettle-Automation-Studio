# Runbook: Lead response and follow-up

## What it does
When someone fills in the website enquiry form, it saves their details to the Enquiries sheet, emails them to say we have received it, and tells the assigned person in Slack. Every hour it reminds that person about any enquiry still marked `new` after 24 hours.

## What it touches
| Tool | Access | Data read | Data written |
|---|---|---|---|
| Website form | Sends to webhook | Enquiry | – |
| Google Sheets – "Enquiries" | Edit | All rows | New rows |
| Gmail | Send | – | Acknowledgement email |
| Slack | Post to #enquiries | – | Notifications and reminders |

## When it runs
- Instantly when a form is submitted.
- Hourly for reminders.

## How to tell it is working
- n8n → Executions: recent runs show green.
- New rows appear in the Enquiries sheet.
- Slack #enquiries shows a message for each new enquiry.

## If it stops
1. Read the alert: it names the failing step.
2. Check the tool for that step is working and its credential in n8n has not expired (Google and Slack connections sometimes need reconnecting).
3. Fix, then re-run the failed execution from n8n → Executions.
4. If enquiries were missed, check the form's own submission log and add them to the sheet by hand.
5. If unsure, deactivate the workflow (the form still works) and contact Fettle support.

## Change log
| Date | Change | By |
|---|---|---|
| 2026-12-19 | First draft | Fettle |
