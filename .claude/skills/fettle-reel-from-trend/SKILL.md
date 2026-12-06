---
name: fettle-reel-from-trend
description: Find what is working on competitor Instagram accounts this week and propose Fettle Automation Studio reel ideas from it. Use when the user says "find the trend", "what's working this week", "do the weekly research", "find me a reel idea", "find the trend and make one", or runs the Monday research step. It reads the watchlist, pulls recent reels per account, ranks outliers by views against each account's own median, proposes three format options mapped to real Fettle services, STOPS for the user's pick, then builds the chosen reel by following the fettle-reel-from-reference build steps. Not for turning a link or idea the user has already pasted into a reel (use fettle-reel-from-reference), not for carousels, and it never posts anything.
---

# fettle-reel-from-trend

Weekly research then one reel. Nothing is published.

## Before anything
1. Read `reels/BRAND.md`, `reels/watchlist.json`, `reels/keywords.json` and `reels/_log/weekly-log.csv` (what Fettle posted and how it did; if empty, say there is no performance history yet).
2. State plainly if `to_add_uk` is empty: the watchlist has no UK small-business accounts, so trends come from AI-automation creators, not from Fettle's buyers.

## The chain
1. **Fetch.** For each watchlist account (start with 2 to 3 if the user wants a quick run) call `alexandria_library_read` with `{"provider":"scrapecreators","capability":"instagram/user-reels","options":{"handle":"<handle>","trim":true}}`. About 12 reels per call; ~1 credit per call observed (unverified; check billing). For a thicker median pass `max_id` from the response for page 2. The result is "retained" in a workspace that expires after 300 seconds.
2. **Extract compact rows** straight away, in one call, with the firecrawl `bash` capability and the returned `workspaceId`:
   `jq -c '[.data.alexandria[].data.items[] | {username: .user.username, code: .code, play_count: .play_count, like_count: .like_count, comment_count: .comment_count, taken_at: .taken_at, caption: ((.caption.text // "") | .[0:140])}]' response.json`
   Save the rows to `reels/_research/<YYYY-MM-DD>-rows.json`. If the workspace expired, reload with `options.requestId` and the command. Never rerun the provider (it charges again).
3. **Rank.** `python3 reels/_tools/rank_reels.py reels/_research/<date>-rows.json --expect <comma-separated handles> --top 10`. Score = views / that account's median. Reels under 7 days old are listed as "still accumulating", not ranked. Read the `flags`: username mismatch, identical like counts, thin median. Report them.
4. **Know the limits and say them.** No transcripts, no follower counts, pinned reels cannot be detected (a first page often mixes old pinned reels with new ones, which can leave too few eligible reels: fetch page 2). Scores are against each account's own median only. The views are scraper values, unverified.
5. **Propose three options, then STOP.** For each: the format (structure only, never wording or footage), the source reel link and score, which real Fettle service on the live site it maps to, a draft hook, and a free comment keyword from the registry with its asset (or "needs a new asset"). Prefer formats not already built (see `reels/` and the runbook menu). Reject ideas relying on cost claims, mass outbound messaging or platform-term breaches. Ask the user to pick one. Do not build until they do.
6. **Build the pick.** Follow `fettle-reel-from-reference` from its step 3 (Map to Fettle) onward: brief and spec, approval, `python3 reels/_tools/make_reel.py reels/<slug>/spec.json`, look at the contact sheet, deliver. A reel whose keyword has `dm_live: false` in `reels/keywords.json` must be reported as a blocker, not "ready to post".
7. **Log.** Add the research file to git. After the user posts, a row goes in `reels/_log/weekly-log.csv`; the next week's run reads it.

## Delivery report must list
What was fetched and credits used, the flags above, what was not verified (no video watched, no transcript), and blockers (hosting, DM automation).
