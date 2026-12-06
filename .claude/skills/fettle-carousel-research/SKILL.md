---
name: fettle-carousel-research
description: Find carousel topics for Fettle Automation Studio's weekly Instagram carousel. Use on Fridays or when the user says "carousel topics", "research the carousel", "what should the carousel be about" or "find carousel ideas". It pulls recent posts from competitor accounts, ranks carousels by engagement against each account's own median, adds topic ideas from Fettle's real service list, picks a service different from this week's reel, proposes three topics with the active visual theme, and STOPS for the user's pick. Then builds with fettle-instagram-carousel-creator. Not for reels (use fettle-reel-from-trend or fettle-reel-from-reference). Never posts without explicit approval.
---

# fettle-carousel-research

## Before anything
1. Read `reels/BRAND.md`, `reels/watchlist.json`, `reels/_log/weekly-log.csv` and the current week's reel folder (to avoid the same service).
2. Run `python3 carousel/_tools/active_theme.py`. The theme changes every 14 days. If a trend suggests switching sooner, propose it; do not set `trend_override` in `carousel/themes.json` until the user approves.
3. Recheck the live site https://fettle-noir.vercel.app for the services you will name.

## Evidence, in order of strength
1. **Competitor carousels (data).** For each watchlist account call `alexandria_library_read` with `{"provider":"scrapecreators","capability":"instagram/user-posts","options":{"handle":"<h>","trim":true}}` (about 1 credit per call observed). Extract compact rows with the firecrawl `bash` capability: `jq -c '[.data.alexandria[0].data.items[] | {username: .user.username, code, media_type, carousel_media_count, like_count, comment_count, taken_at, caption: ((.caption.text // "") | .[0:140])}]' response.json`. The response also carries `user.follower_count`. Save rows to `reels/_research/<date>-carousel-rows.json`. Rank with `python3 carousel/_tools/rank_carousels.py <file>`.
2. **Gaps to say aloud.** The watchlist is reel-heavy: the first page for contentlab.cc held only reels (media_type 2), so there may be no carousels to rank. The carousel `media_type` value (8 is usual) is unconfirmed until a live carousel appears. Carousels have no view counts, so scores measure engagement, not reach. Add carousel-focused and UK small-business accounts to the watchlist.
3. **Fettle's own data.** Past carousels' results in `weekly-log.csv`.
4. **Topic ideas from Fettle's real services** (lead response, invoicing and chasing, booking reminders, content assistant, accounts overview, HR, payroll). Label these "idea, not evidence".

## Propose three topics, then STOP
For each: working title, hook slide line, the real service (different from this week's reel), the carousel shape (checklist, myth vs fact, before/after, step-by-step), the evidence behind it (data or "idea"), and the active theme with why. Ask the user to pick.

## Build the pick
Follow `fettle-instagram-carousel-creator` using the active theme. Before delivering, check: slide text at least 28px, no prices or "free", no unapproved logos, British spelling, fictional example business, closing slide with "Book a 30-minute Hourback call". Export JPEG for Instagram (the creator skill outputs PNG). Show the slides and caption and wait for "approved" before any post. Posting route is the same as the reel: Composio upload, `INSTAGRAM_POST_IG_USER_MEDIA` per slide as carousel items, `INSTAGRAM_CREATE_CAROUSEL_CONTAINER`, then publish only after approval.

## Delivery report must list
Credits used, what was and was not data-backed, the theme and why, unverified items, blockers.
