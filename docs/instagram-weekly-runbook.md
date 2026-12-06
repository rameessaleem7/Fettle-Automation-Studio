# Fettle - weekly Instagram routine (runbook)

Status: draft written 2026-12-06. Nothing here is automated yet. Items marked **(unverified)** were not tested in this session.

## 1. What this gives you
Once a week: research what is working -> you pick the style -> we build 1-2 reels (and optionally a carousel) -> you approve -> it is scheduled/posted to @fettle_automation -> next week we read the real results and let them steer the next pick.

Nothing is published without your approval. That matches what the Fettle site promises ("nothing is posted without your approval").

## 2. The weekly rhythm
| Day | Step | Who | Output |
|---|---|---|---|
| Mon | **Research**: pull recent reels for the watchlist, score each reel (views / that account's median), list the top outliers | Claude (scheduled or on request) | `reels/_log/research-YYYY-MM-DD.md` (top 10 reels, hooks, formats) |
| Mon | **Measure**: enter last week's Instagram Insights into `reels/_log/weekly-log.csv` | You (10 min) | updated log |
| Tue | **Pick the style**: choose 1-2 formats and a topic from the menu in section 5 | You (decision), Claude proposes 3 options | `reels/_log/pick-YYYY-MM-DD.md` |
| Wed-Thu | **Produce**: scripts -> render reel(s) -> carousel if wanted | Claude | `reels/<name>/...mp4`, captions |
| Fri | **Approve and schedule** | You | scheduled posts |
| Following Mon | Repeat; results of this week's posts feed the next pick | | |

## 3. What you need in place (checklist)
- [ ] **Instagram account type.** I believe publishing through the official API needs an Instagram *Professional* (Business or Creator) account, usually linked to a Facebook Page. Confirm for @fettle_automation. **(unverified)**
- [ ] **A posting tool, or post by hand.** Options: Postiz (a scheduler with an Instagram channel; a skill for it exists in this environment) **(unverified: account, pricing and Reels support not tested)**, Meta's own Creator Studio / Meta Business Suite, or posting manually from your phone. Start manual; automate posting only after 3-4 clean weeks.
- [ ] **Research data source.** Firecrawl is connected in this environment and its Instagram providers worked on 2026-12-05. The original doc's Apify route is not connected here **(unverified)**. Either is fine; Firecrawl needs no extra setup in this session.
- [ ] **Lead-magnet assets** the reels promise: INVOICE checklist, ENQUIRY steps, FIVE list. These do not exist yet. Do not post "Comment INVOICE" until the file and the DM reply exist.
- [ ] **A DM reply method** for comment keywords (Instagram's own automated replies, or a tool). Fettle could build this itself and show it as a demo. **(not built)**
- [ ] **Booking link** in bio: https://calendly.com/rameessaleem7/fettle-hourback (from the live site, 2026-12-05). Confirm it is the right one.
- [ ] **Where the work runs.** This session's container is temporary. Anything not committed and pushed to GitHub is lost. See section 7.

## 4. Step 1 - Research (Monday)
**Input:** `reels/watchlist.json`.
**Method (from the doc you attached):** for each account take the latest reels, compute the account's median views (exclude pinned reels and reels under 7 days old), score every reel = views / median, rank. Then read the top reels' captions and, for the best 3-5, watch the actual video (transcripts were not available through the provider used, so a person has to watch).
**Tool call used:** Firecrawl Alexandria provider `scrapecreators`, capability `instagram/user-reels` (handle, `trim:true`, `max_id` for the next page). About 12 reels per call.
**Cost seen:** the tool charged about 1 credit per call in this session; its listing says 2. About 16 calls for 8 accounts x 2 pages. Check your Firecrawl billing. **(unverified)**
**Gaps to fix:** no follower counts came back, so views are not audience-adjusted. No UK small-business accounts have been found yet - add 4-5 (accountants, bookkeepers, trades) to `to_add_uk` first.
**Output file should contain:** top 10 by score, hook line, format, link, date, and a "fits Fettle? yes/no/why" column.

## 5. Step 2 - Pick the style (Tuesday, your call)
Menu of formats already built and tested for look (not for performance):
1. **"Whose only job is..."** story: one workflow, one outcome (Reel 1, invoice chaser, `reels/invoice-chaser/`).
2. **"Everyone says X, nobody shows how"**: numbered steps (Reel 2, `reels/enquiry-reply/`).
3. **"Before you hire..., automate these five"**: numbered list (Reel 3, `reels/five-things/`).
4. **Carousel**, 6-8 slides, 1080x1350, using the carousel skill's directions A/B/C (Noir Gold / Warm Glass / Editorial).
Rules: pick one format and one topic per reel; do not repeat the same format two weeks running; change only the hook between A/B tests so the comparison is fair. This is a working rule, not evidence.
Topic bank (all grounded in the live site's services): lead response, invoicing and chasing, booking reminders and waiting list, content assistant (approve-before-post), accounts overview, HR/leaver checklist, stock re-orders.

## 6. Step 3 - Produce (Wednesday-Thursday)
Everything is in `reels/`:
- `reels/_tools/build_html.py`: shared template and helpers (reads the style from `reels/invoice-chaser/reel.html`).
- `reels/_tools/reel2.py`, `reel3.py`: examples of a script as code (scenes, timings, text).
- `reels/_tools/synth.py`, `make_all.py`: synthesised music bed and sounds. Simple, not professional.
- `reels/_tools/render.js`: renders to MP4 (1080x1920, 24 fps, H.264 + AAC).
To make a new reel: copy `reel3.py` to `reelN.py`, edit text and timings, add its audio entry in `make_all.py`, then:
```bash
python3 reels/_tools/reelN.py
python3 reels/_tools/make_all.py
NODE_PATH=$(npm root -g) node reels/_tools/render.js <folder> <seconds>
```
Needs: Node, Playwright with Chromium, ffmpeg, Python 3 with numpy. All were present in this session's container.
**Better audio:** record your own voiceover, or use Instagram's licensed music at posting time. A generated voice via Composio is possible but may cost money - ask first.
**Content rules (standing rules for all Fettle posts):** never invent facts, results, client names, testimonials or statistics; no pricing or cost claims; examples clearly fictional; British spelling; CTA wording "Book a 30-minute Hourback call" (a "workflow audit" is a longer engagement, not the CTA); show the human approval step where relevant; only Google Sheets, n8n and Slack logos; no examples that may breach platform terms.
**Check before approving:** watch the whole video with sound on a phone; read every on-screen word; check each claim against the live site.

## 7. Step 4 - Approve and publish (Friday)
- Manual first: upload the MP4 in the Instagram app, add caption, hashtags and the booking link in bio, publish or schedule.
- Hashtags: pick 10-15 for relevance (e.g. #Fettle, #WorkflowAutomation, #BusinessAutomation, #n8n, #SmallBusinessUK, #UKSmallBusiness, #SMEUK). These are not chosen from reach data.
- UK rules: the ASA/CAP code applies to marketing claims, and paid or gifted partnerships must be clearly labelled. Check current guidance before posting claims **(not verified here; I am not a lawyer)**.

## 8. Step 5 - Measure (next Monday)
After 7 days, from Instagram Insights, fill one row per reel in `reels/_log/weekly-log.csv`: views, reach, saves, shares, comments, profile visits, new followers, keyword DMs, Hourback bookings.
How to read it: compare each reel to **your own** median, not to other accounts. Saves, shares, DMs and bookings matter more than views for a lead-generation page. Do not draw conclusions from fewer than about 6-8 reels; early numbers are noise. These are rules of thumb, not tested thresholds.

## 9. Running it automatically - options
A. **Manual + Claude on request (recommended to start).** You say "run Monday research" and "build this week's reel". Zero setup, full control.
B. **Scheduled Claude task.** This environment can schedule a recurring task that starts a fresh session each week. Caveats: each run starts from nothing, so the prompt must be self-contained; connectors (e.g. Firecrawl) must be named when the task is created; outputs must be committed and pushed or they are lost; the environment may need network access to the sites involved. **(not created; I would create it only on your say-so)**
C. **n8n workflow (on-brand).** Schedule trigger -> research call -> write results to a Google Sheet -> Slack message asking you to pick -> (after your pick) render job -> approval -> post. Good showcase for Fettle, more build effort, and rendering needs a machine with Chromium and ffmpeg.

## 10. Unverified / known gaps
- Instagram API and Postiz details (account type, Reels upload, limits, cost).
- Firecrawl credit cost per run; Apify route not tested.
- No UK small-business accounts in the watchlist yet.
- Transcripts unavailable: top reels must be watched by a person.
- Reels were checked as still frames and audio levels only, not played through on a phone.
- Lead magnets and DM replies not built.
- The Fettle website source is not in this repo; brand values were read from the live site on 2026-12-05 and the site has changed theme before, so recheck before each new design.

## 11. Decisions I need from you
1. Start with option A (manual) and revisit scheduling after 3-4 weeks? (recommended)
2. Which day suits you for Monday research and Friday approval?
3. Posting tool: manual from the Instagram app, or set up Postiz?
4. Voice: your own voiceover, a generated voice (may cost), or music only?
5. Who writes the lead magnets first: INVOICE checklist, ENQUIRY steps, FIVE list?
