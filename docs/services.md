# Services

Taken from the Fettle website (https://fettle-noir.vercel.app/). We organise by department, not by software: if a tool has an API, or even just an inbox, it can usually be connected.

## Core services

### Customers and money

| # | Service | Promise | How it runs | Included |
|---|---|---|---|---|
| 01 | **Lead response and follow-up** | Never miss an enquiry | Enquiry arrives → logged → acknowledged → assigned → reminder → closed | Capture from form/email/messaging; instant acknowledgement; assignment to a named person; follow-up reminders |
| 02 | **Invoicing and payment chasing** | Get paid faster, chase less | Job completed → invoice draft → person approves → sent → reminders → paid | Drafts from job/sales data; reminder sequence; payment status tracking; weekly overdue summary |
| 03 | **Content assistant** | Consistent posting, without the time sink | Photos and notes → AI draft → person approves → scheduled → published → monthly summary | Brand voice setup; content calendar; draft-and-approve; scheduling; monthly summary |

### Insight and support

| # | Service | Included |
|---|---|---|
| 04 | **Accounts overview** | Takings and spend from accounting software; expenses by day and category; profit to date vs last month; morning email summary |
| 05 | **Business overview dashboard** | Data joined from existing tools; key numbers agreed with the client; out-of-range alerts; built on low-cost tools the client owns |
| 06 | **Run and support** | Monitoring and failure alerts; fixes and platform updates; small monthly changes; monthly run report |

## By department

| Department | Outcome | Typical automations |
|---|---|---|
| Operations | Jobs move from booked to done without chasing | Enquiries logged/assigned/acknowledged; job sheets from bookings; stock re-orders on thresholds; daily team digest; booking reminders with cancelled slots offered to a waiting list; enquiry follow-ups |
| HR | People admin handled once | New-starter setup from one record; holiday/absence approval and logging; expiry tracker for right-to-work, background checks and training (alerts at 90/60/30 days); leaver checklist. *Compliance responsibility stays with the client.* |
| Payroll | Hours and expenses reach payroll checked and on time | Approved hours from rotas/timesheets; overtime and holiday totals for a person to check; expense claims with receipts; payroll export for accountant/software |
| Invoicing | Invoices from finished work; overdue ones chased | Drafts for approval; reminders before/after due date; payment status; weekly overdue summary |
| Stock and inventory | Figures you can trust | Stock in step across till, website and spreadsheet; low-stock alerts with draft PO; deliveries checked against orders; weekly slow-movers and wastage |
| Marketing | Regular posts, nothing out without approval | Drafts from photos/notes; one content calendar; approval before scheduling; publishing on schedule |
| Any other | Designed around how the team works | Map the work; find stalls and re-typing; automate the routine; client approves each step |

## Example scenarios (from the website)

- A physiotherapy practice sends reminders 48 h and 2 h before each session, and offers cancelled slots to the waiting list.
- A home-improvement firm acknowledges every website enquiry within a minute and passes it to a named estimator.
- A cleaning company drafts invoices from signed-off jobs; clients are reminded 3 days before and 7 days after the due date.
- A café owner sends a few photos each week and approves three draft posts from their phone.

## Launch priority (proposed — confirm)

The website does not rank services. This is a suggested order, to be confirmed by the owner:

1. **Lead response and follow-up** – fastest visible win; reference build in [`workflows/lead-response/`](../workflows/lead-response/).
2. **Invoicing and payment chasing** – direct cash-flow benefit.
3. **Run and support** – recurring revenue that sits under every build.

Entry point for every client: the free **30-minute Hourback call**, optionally followed by a paid **workflow audit**.
