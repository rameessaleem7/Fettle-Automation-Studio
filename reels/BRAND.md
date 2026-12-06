# Fettle reels: brand and content rules

Single source of truth for every reel skill and runbook. Read the live site before designing: https://fettle-noir.vercel.app (tokens last read 2026-12-05; the site has changed theme before, so recheck).

## Visual tokens (as read from the live site)
- Background warm grey `#DDDCD8`; ink `#131316`; muted text `#646364`; card `#E9E8E4`; hairline `#C9C8C5`.
- Accent gold `#c8962f` (gradient on the key word of a headline). Dark panels (`#131316`) for system / workflow visuals.
- Fonts: Geist (text) and Geist Mono (small labels). Vendored in `reels/_tools/fonts/` (SIL Open Font License, see licence file there).
- Logo: the clock mark. Handle: @fettle_automation.
- Feel: elegant, modern, premium, generous space, strong hierarchy, never cluttered.

## Content rules (non-negotiable)
1. Never invent facts, statistics, results, client names or testimonials. If a figure would help, leave it out or ask the owner for a real one.
2. No pricing or cost claims (no £, $, "free", "cheap", "per month").
3. Example businesses must be clearly fictional, and the reel says so ("Illustrative example" tag plus an example label).
4. British spelling. Audience: UK SME owners, founders and decision-makers.
5. Call to action wording is exactly: **Book a 30-minute Hourback call**. A "workflow audit" is a longer engagement and is never the CTA.
6. If the site promises a human approval step ("nothing is posted without your approval"), the visuals must show it, never contradict it.
7. Only Google Sheets, n8n and Slack logos are approved. No other third-party logos or brand names on screen (e.g. WhatsApp, OpenAI, LinkedIn).
8. No examples that may breach a platform's terms (e.g. automated LinkedIn connection requests).
9. No garbled or placeholder text anywhere on screen.
10. Phone readability: no text under 28px at 1080 wide.
11. Do not copy another creator's wording, footage or assets. Reuse structure only (hook shape, order of beats).
12. Every "Comment KEYWORD" promise needs a real lead-magnet asset and a DM reply. If it does not exist yet, list it as a blocker in the delivery report.

## Services that reels may show (all on the live site)
Lead response and follow-up; invoicing and payment chasing; content assistant (draft, you approve, then schedule); accounts overview; business overview dashboard; run and support; plus departments: operations, HR, payroll, invoicing, stock, marketing.

Registry flags (reels/keywords.json): `asset_ready` = the PDF exists and passed lint; `dm_live` = it is hosted and the DM auto-reply is on. Do not post a reel whose keyword has `dm_live: false`.
