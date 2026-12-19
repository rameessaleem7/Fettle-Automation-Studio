# Workflow specification: Lead response and follow-up

**Service:** 01 – Lead response and follow-up ("Never miss an enquiry")
**Version:** 0.1  **Status:** Reference build (demo) – logic tested locally; live test to do

## Purpose
Every new enquiry is logged, acknowledged and assigned straight away, with follow-up reminders until someone replies.

## Scenario
A home-improvement firm acknowledges every website enquiry within a minute and passes it to a named estimator.

## Trigger
- **Part A:** HTTP POST from the website enquiry form to an n8n webhook.
- **Part B:** Schedule, every hour during working hours.

## Data
| Field | Source | Personal data? | Stored where |
|---|---|---|---|
| name | form | Yes | Enquiries sheet |
| email | form | Yes | Enquiries sheet |
| phone | form (optional) | Yes | Enquiries sheet |
| message | form | Possibly | Enquiries sheet |
| received_at | n8n | No | Enquiries sheet |
| assigned_to | n8n (rule) | No | Enquiries sheet |
| status | n8n / team | No | Enquiries sheet (`new` → `contacted` → `closed`) |

Retention: delete or anonymise closed enquiries after the period agreed with the client.

## Steps
**Part A – capture (target: under 1 minute)**
1. Webhook receives the enquiry.
2. Normalise fields; add `received_at`, `status = new`, `assigned_to`.
3. Append a row to the Enquiries sheet (Google Sheets).
4. If an email address was given, email an acknowledgement (Gmail).
5. Post to Slack, naming the assigned person; if there was no email, the message asks them to phone.

**Part B – follow-up**
1. Read the Enquiries sheet.
2. Keep rows where `status = new` and `received_at` is more than 24 hours ago.
3. Post a Slack reminder for each, to the assigned person.
4. Repeats every hour until a person sets `status` to `contacted` or `closed`.

## Human decisions
- The reply to the customer is written by a person. The automation only acknowledges.
- A person marks the enquiry `contacted` / `closed`.

## Failure paths
| Failure | Behaviour | Who is alerted |
|---|---|---|
| Sheet write fails | Retry 3 times, then stop | Named owner via n8n error workflow |
| Acknowledgement email fails | Retry 3 times; enquiry still logged | Named owner |
| Slack post fails | Retry; enquiry still logged | Named owner by email |
| Malformed form data (no email) | Log the row, skip the acknowledgement | Assigned person in Slack |

## Success measure
- Time from enquiry to acknowledgement under 1 minute.
- No enquiry left at `status = new` for over 48 hours.
