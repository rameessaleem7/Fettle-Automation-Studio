# Lead and marketing dashboard: design

**Status:** draft for approval, 25 December 2026. Nothing has been built.

## What it is and why

A private page for running Fettle Automation Studio day to day. It shows which Instagram posts bring in leads, who is waiting for a reply, which calls are booked and where each client is up to.

It works on a computer (landscape) and on a phone (one column). The layout follows the [agreed mockup](https://claude.ai/artifact/QRocTsxBxo13x5mrPcd1K5), which is private to Ramees.

**It works if** Ramees can open it each morning and know what to do first, without checking Instagram, Calendly and a spreadsheet separately.

**It has failed if** it shows out-of-date or made-up figures as if they were real, exposes anyone's details, or takes more upkeep than it saves.

## What was decided

Agreed with Ramees:

- Everything runs online. No computer has to stay on.
- This repository becomes private and holds the code, posts, schedule, leads, clients, messages and bookings.
- GitHub runs the updates every 15 minutes.
- Landscape on a computer, one column on a phone.

Everything marked **(my call)** below is a suggestion that Ramees can change.

## Ways of doing it

| Approach | For | Against |
|---|---|---|
| **GitHub runs the updates (chosen)** | Everything in one place; fits the free allowance | About 15 minutes behind; steps are code, not boxes on a screen |
| n8n's own hosting | Instant; same tool as client work | Monthly cost |
| n8n on our own server | Instant; low cost | We look after security, updates and backups |
| Google Apps Script | Free | Details live in a Google Sheet, not here |
| Make | Little to look after | Details pass through another company |

## How it works

```
Calendly + Instagram
        |   every 15 minutes
        v
GitHub runs the update program
        |   saves only what changed
        v
"data" branch of this repository  <--- changes made on the dashboard
        |
        v
Dashboard page on Cloudflare, behind a login
```

1. **Update program.** A small program in this repository, started by GitHub on a timer. It fetches bookings and messages every time, and post results once a day.
2. **Data branch.** A separate branch called `data` holds plain files: `leads`, `bookings`, `messages`, `posts`, `post-results` and `todo`. The code stays on `main`, so people's details never mix with it.
3. **Dashboard page.** It reads those files when opened and again every minute **(my call)**. Approving a post or moving a lead saves back to the same files.

Both the update program and the dashboard check that a file hasn't changed before saving over it. If it has, they read it again and reapply the change, so neither wipes out the other's work.

### Where the page is hosted

Cloudflare's free plan **(my call)**, not Vercel. Vercel's terms limit its free plan to [personal or non-commercial use](https://vercel.com/legal/terms#4-hobby-plan), and its paid plan is [$20 per user a month](https://vercel.com/docs/plans/hobby). Cloudflare's free plan allows [100,000 requests a day](https://developers.cloudflare.com/workers/platform/pricing/) and includes a [login for up to 50 people](https://www.cloudflare.com/plans/zero-trust-services/). I found no ban on business use in [its terms](https://www.cloudflare.com/terms/).

Only Ramees's email address can log in. The whole page is locked, including test versions.

## What each page shows

### Home

- **Path to a client**, this month against last month: posts, profile visits, leads, calls booked, new clients. It also names the post that brought in the most leads. Months are calendar months in UK time.
- **To do today**, worked out from the data: messages waiting for a reply (red after 24 hours), today's calls, calls with no outcome recorded, no-shows to rebook, and posts to approve in the next 7 days. Each has an **Open** button.
- **Calendar**, Monday to Friday, this week and next: calls and planned posts. Choosing a call shows its details and the outcome buttons: Proposal, Client, Lost or No-show.
- **Instagram messages**: the latest three.

### Messages

Conversations and how long each has waited. **Reply in Instagram** opens Instagram; replies are not sent from the dashboard. **Make lead** adds the person to Leads.

### Leads and clients

- **Leads:** name, stage, next step, source, post and notes. Stages are New, Call booked, No-show, Proposal sent, Client and Lost. Leads from LinkedIn or referrals are typed in.
- **Clients:** stage (Audit, Design, Build, Run), next step and what is still needed.

### Posts

- **Results:** leads, views, reach, saves, shares, comments, profile visits and new followers, plus who each post brought in.
- **Coming up:** Idea, Draft, Needs approval, Approved, Posted. Approving marks a post as ready. Ramees still posts it on Instagram and then picks the matching post, so its results link up.

Every page shows when the data was last updated. A missing figure shows as "Not available", never as zero.

## How a lead is linked to its source

- **Source is automatic for bookings.** Each place we share the Calendly link gets its own tagged version (Instagram, website, LinkedIn). Calendly [passes the tag back](https://developer.calendly.com/docs/getting-started/frequently-asked-questions) with the booking.
- **The post is chosen by hand.** Instagram's profile link is shared by every post, so the dashboard can't know which one someone saw. Ramees picks it when they mention it, or leaves it as "Not known".
- **A new booking creates a lead** at "Call booked". If that person is already a lead, **Join to a lead** combines the two **(my call)**. A rescheduled booking updates the same lead.
- **A cancelled booking** leaves the calendar, and the to-do list asks whether to offer a new time **(my call)**.

## Protecting people's details

- **The repository must be private first.** The update program checks this on every run and stops if the repository is public.
- **Kept:** name, business, messages, call times and the answer given when booking. **Not kept:** email addresses and phone numbers, which stay in Calendly and Instagram.
- **Deleted automatically (my call):** messages from people who never became leads after 90 days, and lost leads after 12 months.
- **Deleting someone on request:** removes them from every file, then clears the data branch's old versions straight away. The same clean-up runs weekly. GitHub may keep hidden copies for a while; [its guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) covers asking for their removal.
- **Run records** never include names or message text.
- **Before real data goes in,** the privacy policy needs to mention that Instagram messages and bookings are stored this way. This isn't legal advice: check the wording against current ICO guidance.

## Keys and connections

Ramees enters each key directly into the settings below. Keys never go in a file or a chat.

| Key | Kept in | Used for |
|---|---|---|
| Calendly | GitHub Secrets | Reading bookings |
| Instagram | GitHub Secrets | Reading messages and post results |
| Renewal key, this repository only | GitHub Secrets | Saving the renewed Instagram key |
| Dashboard key, this repository only | Cloudflare | Reading and saving the data files |

The Instagram key [lasts 60 days](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login), so a weekly job renews it. Reading Instagram needs a professional account and a Meta app.

## When something goes wrong

- If one connection fails, the others still update and the last good data stays in place.
- The dashboard names the connection that failed and says how to fix it. It also warns if nothing has updated for an hour.
- The failed run is reported as failed, so GitHub can email about it. The email setting is to be checked during set-up.
- If a save fails, the dashboard says so and keeps what was typed.

## Costs and limits

- **GitHub:** about 2,976 runs a month. On the smallest machine, at [$0.002 a minute](https://docs.github.com/en/billing/reference/actions-runner-pricing) with each run rounded up to a minute, that is about $6 of the [$12 monthly allowance](https://docs.github.com/en/billing/concepts/product-billing/github-actions) on the free plan. This is an estimate until measured. If runs take longer than a minute, we move to every 30 minutes.
- **No surprise bill:** with no payment card on the GitHub account, GitHub stops the runs once the allowance is used.
- **Timing:** GitHub's timer can run late, so "every 15 minutes" is a target, not a promise.
- **Instagram:** post results can be up to 48 hours behind. Profile visits and new followers aren't given for Reels. Only the latest 20 messages in a conversation have full details.

Prices and limits were checked on 25 December 2026 and can change.

## Not in the first version

- Replying to messages or publishing posts from the dashboard.
- Website enquiries. The site has no form yet, only the Calendly link.
- Moving the lead-response workflow. It stays in n8n and is separate from this.
- More than one user, and any client-facing view.

## Build order

Each step can be tried before the next one starts. Steps 1 and 2 use made-up data only.

1. **Private and tidy.** Ramees makes the repository private. We update `LICENSE`, `CONTRIBUTING.md` and `docs/tech-stack.md`, which currently say the repository is public, ban client data and name n8n as the main tool.
2. **Dashboard with sample data**, behind the login, on computer and phone.
3. **Calendly.** Real bookings, source tags and lead creation.
4. **Instagram messages.** Prove it with one real message before building the rest.
5. **Instagram post results** and the monthly figures.

The timer only works from the `main` branch, so each step goes live when it is merged.

## How we'll know it works

- The update program is tested against saved sample replies from Calendly and Instagram, including errors, empty replies and cancelled bookings.
- Two saves at the same moment both survive.
- Deleting a sample person leaves no trace of them in the files or the branch history.
- The run records contain no names or message text.
- Someone who isn't logged in sees only the login page.
- Every page fits 1440 × 810 and 390 × 844 with no sideways page scrolling, and is checked once on Ramees's own phone.
- After one week, the actual GitHub usage is compared with the $6 estimate.

## Left to the builder

File layouts, the programming language and libraries (as few as possible), how the page is published to Cloudflare, and the exact minutes the timer uses. The page follows Fettle's existing colours, font and logo.

## To confirm while building

- That Instagram messages can be read with Meta's Standard Access. Meta says this is enough for an account you own, but warns some features may be limited.
- Which Instagram figure to use for monthly profile visits.
- That the dashboard fits Cloudflare's free limit of 10 milliseconds of processing per request.
