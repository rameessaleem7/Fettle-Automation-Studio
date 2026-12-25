# Fettle Automation Studio

**Admin, engineered out.**

Fettle is a UK workflow automation studio for small and medium businesses (SMEs). We design, build and run the automations that connect the tools a business already pays for, so the team stops copying data between them.

- Website: https://fettle-noir.vercel.app/
- Book a 30-minute Hourback call: https://calendly.com/rameessaleem7/fettle-hourback

## The problem we solve

Manual admin rarely shows up as a line on a spreadsheet. It shows up as:

| | Cost | What it looks like |
|---|---|---|
| C-01 | Re-keying | The same customer details typed into the inbox, CRM, quote, invoice and accounts. |
| C-02 | Waiting | Work sits until someone notices it; quotes and chases go out late. |
| C-03 | Single points of failure | One person knows how the month-end export works. |
| C-04 | Attention | Constant copy, paste and chase leaves little room for customers, quotes and decisions. |

## Who it is for

UK SMEs whose tools do not talk to each other: trades and home-improvement firms, clinics and practices, cafés and retail, cleaning and service companies, and any team that re-types the same data between systems.

## How we work: Audit → Design → Build → Run

| Stage | What happens | Output |
|---|---|---|
| 01 Audit | Sit with the people who do the work and map every tool, hand-off and workaround. | Workflow map and ranked list of what to automate first |
| 02 Design | Draw each automation before building it: triggers, data, failure paths, who gets told. | Signed-off specification per workflow |
| 03 Build | Build on n8n, hosted where the client chooses; test on real cases; run alongside the team before switching over. | Tested workflows, live in the client's accounts |
| 04 Run | Monitor every run, fix what breaks, adjust as the business changes — or hand over with a runbook. | Monitoring, alerts, runbook and support |

Clients can stop after any stage and keep what has been made.

## Principles

- **Reliability** – retries, error handling and an alert that reaches a person.
- **Documentation** – every automation ships with a plain-English runbook.
- **UK and GDPR-aware** – personal data mapped and minimised; UK or EU hosting available.
- **You own it** – workflows run in the client's accounts. No lock-in.
- **Honesty** – if something is not worth automating, we say so.

## What is in this repository

| Folder | Contents |
|---|---|
| [`docs/`](docs/) | Services, tech stack, roadmap and internal documentation |
| [`workflows/`](workflows/) | Workflow specifications, n8n exports and runbooks — one folder per workflow |
| [`scripts/`](scripts/) | Helper scripts used alongside workflows |
| [`templates/`](templates/) | Reusable client documents (onboarding checklist, specs, runbooks) |
| [`brand/`](brand/) | Fettle's logo and how to use it |
| [`marketing/`](marketing/) | Fettle's adverts and the files they are made from |

Start with [docs/services.md](docs/services.md) and [docs/roadmap.md](docs/roadmap.md).

## Contributing and licence

See [CONTRIBUTING.md](CONTRIBUTING.md). This repository is **not open source** — see [LICENSE](LICENSE).
