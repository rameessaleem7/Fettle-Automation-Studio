# Tech stack

## Decision

**Primary platform: [n8n](https://n8n.io/)**, hosted where the client chooses (client-owned cloud or server, UK or EU region available).

This matches what the website promises clients.

## Why n8n

| Requirement (from our principles) | How n8n meets it |
|---|---|
| **You own it / no lock-in** | n8n can be self-hosted, so workflows and data run on infrastructure the client controls. |
| **UK and GDPR-aware** | Self-hosting lets us choose a UK or EU region and keep personal data out of third-party automation services. |
| **Works with existing tools** | Connects to hundreds of business tools, plus generic HTTP, webhook and email nodes. |
| **Custom logic** | Code nodes let us write logic where off-the-shelf connectors fall short. |
| **Reliability** | Supports retries, error workflows and alerting, which our runbooks rely on. |

## Alternatives considered

| Option | Why not primary |
|---|---|
| Zapier | Hosted only; harder to offer "runs on your infrastructure"; costs typically scale per task. |
| Make (Make.com) | Hosted only; same ownership and data-location concerns. |
| Custom code only (Python/Node) | Most flexible, but slower to build and harder for clients to maintain without us. |

> The comparison above is a general assessment, not a measured benchmark. Pricing and hosting options of these platforms change — check their current pricing pages before quoting a client.

## Supporting tools

| Use | Tools (examples; pick per client) |
|---|---|
| Data store / lightweight DB | Google Sheets, Airtable, or the client's CRM |
| Team notifications | Slack, Microsoft Teams, email |
| AI drafting (content assistant, plain-English queries) | An LLM API called from n8n, always with a human approval step |
| Scripts | Python or JavaScript in [`scripts/`](../scripts/) |
| Version control | This repository — n8n workflow JSON exports are committed under `workflows/` |

The website's live demo uses **Google Sheets → n8n → Slack**.

## Hosting checklist per client

- [ ] Hosting location agreed (UK or EU)
- [ ] n8n instance owned by the client's account
- [ ] Credentials stored in n8n's credential store, never in this repo
- [ ] Error workflow configured to alert a named person
- [ ] Backups of workflow exports committed here
