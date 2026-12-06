---
name: fettle-reel-from-reference
description: Make ONE Fettle Automation Studio Instagram reel from whatever the user pastes. Use when the user pastes an Instagram or TikTok reel link, a screenshot, a caption, an article, a script or just an idea and says things like "I need one reel like this", "make a reel like this", "do this for Fettle", "turn this into a reel", or "reel from this link". It reads the reference, extracts the structure only (never the wording or footage), maps it to a real Fettle service, writes a brief and script for approval, then builds a 1080x1920 captioned MP4 with music and sounds, runs automated checks, and delivers it. Not for carousels (use fettle-instagram-carousel-creator), not for finding trends on its own (that is the separate trend skill), not for LinkedIn posts, and it never posts anything.
---

# fettle-reel-from-reference

Turn one pasted reference into one finished Fettle reel. Nothing is published; the owner approves and posts.

## Before anything
1. Read `reels/BRAND.md` (brand tokens and the non-negotiable content rules). Recheck the live site https://fettle-noir.vercel.app for the service you will show; do not rely on memory.
2. Work from the repo root. Needs: Node with Playwright and Chromium, ffmpeg, Python 3 with numpy (all present in the cloud container used so far). If a tool is missing, say so and stop; do not fake a result.

## The chain
1. **Intake.** Classify what was pasted.
   - Instagram reel link: call `alexandria_library_read` with `calls: [{"provider":"scrapecreators","capability":"instagram/post","options":{"url":"<reel url>"}}]` (returns caption, views, likes, comments, duration, owner). TikTok link: same tool, capability `tiktok/video`.
   - Text, caption, article or screenshot: read it directly.
   - Transcripts are NOT available. If the video content cannot be seen, ask the user to describe or paste the beats. Never invent what a video shows.
2. **Extract structure only.** Hook shape, order of beats, call-to-action type. Record the reference's stats as "scraper values, unverified". Do not reuse wording, product names, footage or claims.
3. **Map to Fettle.** Pick one real service from the live site (lead response, invoicing and chasing, booking reminders, content assistant, accounts overview, and so on). Use the site's own fictional example business. Reject ideas that rely on cost claims, outbound mass messaging, or anything breaching a platform's terms. Read `reels/keywords.json` and pick a comment keyword that is not taken (one keyword = one DM reply = one asset); give the spec a `lead_magnet_id`. The builder refuses a keyword that already maps to a different asset.
4. **Brief and script, then STOP for approval.** Create `reels/<slug>/brief.md` (reference URL, structure extracted, what was deliberately not copied, service mapping, keyword and lead magnet) and `reels/<slug>/spec.json`. Show the user the hook, the beats and the comment keyword. Wait for a yes, unless they said "just make it".
5. **Build.** `python3 reels/_tools/make_reel.py reels/<slug>/spec.json`. It builds the page, music and sounds, runs the checks, renders the MP4 and a contact sheet. If checks fail, fix the SPEC (shorter text, fewer items). Never weaken `check.js`.
6. **Look at it.** Open `reels/<slug>/contact-sheet.png` yourself. Automated checks missed stray `*` characters once; your eyes are part of the check.
7. **Deliver.** Send the MP4 and contact sheet to the user. Commit and push `reels/<slug>/` (the soundtrack WAV is git-ignored and regenerable). Do not post anything.

## Spec format (`reels/<slug>/spec.json`)
```json
{
  "title": "Fettle reel: <name>",
  "keyword": "ENQUIRY",
  "lead_magnet": "the checklist",
  "lead_magnet_id": "enquiry-response-checklist",
  "scenes": [
    {"type": "hook", "lines": ["We built a workflow", "whose only job is", "*never missing an enquiry.*"], "sub": "optional line"},
    {"type": "steps", "title": "What *happens* next", "label": "Example: a fictional ...", "items": [{"title": "...", "desc": "...", "approve": false, "cue": "chime"}], "note": "optional"},
    {"type": "list", "title": "...", "items": [{"title": "...", "desc": "..."}]},
    {"type": "beforeafter", "title": "Before and *after.*", "before": ["..."], "after": ["..."]},
    {"type": "tagline", "lines": ["Never miss", "*an enquiry.*"], "sub": "optional"},
    {"type": "cta"}
  ]
}
```
- `*words*` become the gold gradient highlight. The last scene must be `cta`.
- Timing, total duration and sound cues are computed from the spec; never set them by hand.
- Limits: keep titles to about 30 characters per line, at most 5 items in `steps`/`list`, 3 to 4 short lines in before/after. Item `"approve": true` shows the human approval button. There is no dashboard or timeline scene type yet; ask before adding one.
- The CTA text (**Book a 30-minute Hourback call**), `@fettle_automation` and the "Illustrative example" tag are fixed by the builder.

## What the automated checks do
Keyword collisions (builder), scene content taller than its box, text outside the safe area (kept above y=1560 as a conservative margin for Instagram's caption area; Meta's exact figures not verified), overlapping text, text under 28px, Geist not loaded, stray markup characters, missing required text, prices, "free" (but "free up" and "hands-free" are allowed), guarantees, "100%", unapproved brand names, placeholder text. Warnings (US spellings, numbers on screen) need a human decision.

## Delivery report must include
- Where the files are, and the reference URL used.
- Verified: checks passed, contact sheet reviewed. Not verified: audio was not listened to, not played on a phone.
- **Blockers:** the lead magnet for the comment keyword and its DM reply, if they do not exist yet (they currently do not for any reel).
- Anything assumed (example business, timings from the site's own examples).
- Reminder that UK advertising rules (ASA/CAP) apply to marketing claims; check before posting.

## Related, do not confuse
- `fettle-instagram-carousel-creator`: carousels, not reels.
- Trend-finding reel skill (separate, not built yet).
- `reanimate`: optional, only on the user's own computer, for copying motion from a reference site. Not required here.
