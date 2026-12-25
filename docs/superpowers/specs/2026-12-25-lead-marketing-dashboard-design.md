# Lead and marketing dashboard: design

**Status:** draft for approval, 25 December 2026. Nothing has been built. Second version: everything now runs on Cloudflare.

## What it is and why

A private page for running Fettle Automation Studio day to day. It shows which Instagram posts bring in leads, who is waiting for a reply, which calls are booked and where each client is up to.

It works on a computer (landscape) and on a phone (one column). The layout follows the [agreed mockup](https://claude.ai/artifact/QRocTsxBxo13x5mrPcd1K5), which is private to Ramees.

**It works if** Ramees can open it each morning and know what to do first, without checking Instagram, Calendly and a spreadsheet separately.

**It has failed if** it shows out-of-date or made-up figures as if they were real, exposes anyone's details, or takes more upkeep than it saves.

## What was decided

Agreed with Ramees:

- Everything runs online. No computer has to stay on.
- Everything moves to Cloudflare. This replaces the earlier plan for GitHub to run the updates.
- This repository becomes private.
- Landscape on a computer, one column on a phone.

Everything marked **(my call)** below is a suggestion that Ramees can change. The biggest one: "everything" includes the saved details, so leads, clients, messages, bookings and posts are kept in a private Cloudflare database instead of this repository. The repository holds only the code.

## Ways of doing it

| Approach | For | Against |
|---|---|---|
| **Cloudflare runs everything (chosen)** | One place for the page, login, updates and details; free to start; people's details stay out of GitHub | About 15 minutes behind; the free plan allows very little processing per run |
| GitHub runs the updates (first version) | Details sit beside the code | Two services to connect; deleting someone means rewriting the repository's history |
| n8n's own hosting | Instant; same tool as client work | Monthly cost |
| n8n on our own server | Instant; low cost | We look after security, updates and backups |
| Google Apps Script | Free | Details live in a Google Sheet |
| Make | Little to look after | Details pass through another company |

## How it works

```
Calendly + Instagram
        |   every 15 minutes
        v
Update program  ---->  Private database  <---->  Dashboard page
                                                 (behind a login)

        All three run on Cloudflare.
        GitHub holds the code and passes changes to Cloudflare.
```

1. **Update program.** Cloudflare [starts it on a timer](https://developers.cloudflare.com/workers/configuration/cron-triggers/). It fetches bookings and messages every 15 minutes, and post results once a day. Each job runs separately **(my call)**, so a problem with one doesn't stop the others.
2. **Private database.** It holds leads, clients, bookings, messages, posts, post results and the to-do list. It is [set to stay in the EU](https://developers.cloudflare.com/d1/configuration/data-location/) **(my call)**, because Cloudflare has no UK-only option. This has to be chosen when the database is created.
3. **Dashboard page.** It reads the database when opened and again every minute **(my call)**. Approving a post or moving a lead saves straight to the database.
4. **Code.** When a change is merged to `main`, Cloudflare [publishes it automatically](https://developers.cloudflare.com/workers/ci-cd/builds/).

The update program never overwrites anything typed on the dashboard, such as notes, stages or next steps.

### Login

Only Ramees's email address can log in, using [Cloudflare's own login](https://developers.cloudflare.com/workers/configuration/cloudflare-access/). It is [free for up to 50 people](https://www.cloudflare.com/plans/zero-trust-services/). The whole page is locked, including test versions. Test versions use a separate database that only holds made-up details.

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

- **Real details never go in the repository**, private or not. The existing rule in `CONTRIBUTING.md` stays as it is.
- **Kept:** name, business, messages, call times and the answer given when booking. **Not kept:** email addresses and phone numbers, which stay in Calendly and Instagram.
- **Deleted automatically (my call):** messages from people who never became leads after 90 days, and lost leads after 12 months.
- **Deleting someone on request:** one button removes them from the database. Cloudflare's automatic backups can still restore deleted details for [7 days on the free plan](https://developers.cloudflare.com/d1/reference/time-travel/), or 30 on the paid plan. The update program keeps a scrambled marker, not a name, so that it doesn't fetch the same person again.
- **Run records** never include names or message text.
- **Before real data goes in,** the privacy policy needs to mention that Instagram messages and bookings are stored this way, with Cloudflare. This isn't legal advice: check the wording against current ICO guidance.

**Backups.** Those same backups let us undo a mistake for 7 days. A **Download a copy** button saves everything to Ramees's computer **(my call)**, because nothing is kept in the repository any more. Downloaded copies need deleting by hand when someone asks to be removed.

## Keys and connections

Ramees enters each key directly into Cloudflare's settings. Keys never go in a file or a chat.

| Key | Used for |
|---|---|
| Calendly | Reading bookings |
| Instagram | Reading messages and post results |
| Lock key | Scrambling the renewed Instagram key before it is saved |

The Instagram key [lasts 60 days](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login), so the update program renews it every week and saves the new one, scrambled, in the database. Reading Instagram needs a professional account and a Meta app.

## When something goes wrong

- If one connection fails, the others still update and the last good data stays in place.
- The dashboard names the connection that failed and says how to fix it. It also warns if nothing has updated for an hour.
- If a save fails, the dashboard says so and keeps what was typed.

## Costs and limits

- **Expected cost: nothing to start.** The free plan includes [100,000 requests a day](https://developers.cloudflare.com/workers/platform/limits/), [5 GB of database storage](https://developers.cloudflare.com/d1/platform/pricing/) and 5 timers. This should use a small part of that.
- **Main risk:** the free plan allows only 10 milliseconds of processing per run. Waiting for Calendly or Instagram doesn't count. Splitting the jobs up should keep each one small, but this is unproven until measured. If it isn't enough, the paid plan starts at [$5 a month](https://developers.cloudflare.com/workers/platform/pricing/).
- **Business use:** I found no ban on it in [Cloudflare's terms](https://www.cloudflare.com/terms/). Vercel limits its free plan to [personal or non-commercial use](https://vercel.com/legal/terms#4-hobby-plan).
- **Instagram:** post results can be up to 48 hours behind. Profile visits and new followers aren't given for Reels. Only the latest 20 messages in a conversation have full details.

Prices and limits were checked on 25 December 2026 and can change.

## Moving the rest to Cloudflare

These are separate pieces of work. The dashboard doesn't have to wait for them.

- **The Fettle website.** It is built with Next.js, which [Cloudflare supports](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/), though the tool it recommends is still in beta. The website's code isn't in this repository, so we need to find it first. The `fettle-noir.vercel.app` address belongs to Vercel, so the site will get a new address and any links to the old one need changing. The old site stays up until the new one is checked.
- **The lead-response workflow.** n8n needs a computer or server that stays on, so it can't simply be copied across. It would be rebuilt as a small Cloudflare program. Until then it stays in n8n.

## Not in the first version

- Replying to messages or publishing posts from the dashboard.
- Website enquiries. The site has no form yet, only the Calendly link.
- Moving the website or the lead-response workflow (see above).
- More than one user, and any client-facing view.

## Build order

Each step can be tried before the next one starts. Steps 1 and 2 use made-up data only.

1. **Set up.** Ramees makes the repository private and opens a Cloudflare account, if there isn't one already. We update `LICENSE`, which says the repository is public, and `docs/tech-stack.md`, which needs Cloudflare adding.
2. **Dashboard with sample data**, behind the login, on computer and phone.
3. **Calendly.** Real bookings, source tags and lead creation.
4. **Instagram messages.** Prove it with one real message before building the rest.
5. **Instagram post results** and the monthly figures.

## How we'll know it works

- The update program is tested against saved sample replies from Calendly and Instagram, including errors, empty replies and cancelled bookings.
- An update arriving while Ramees is typing doesn't lose what was typed.
- Deleting a sample person removes them from every part of the database, and the next update doesn't bring them back.
- The run records contain no names or message text.
- Someone who isn't logged in sees only the login page.
- Every page fits 1440 × 810 and 390 × 844 with no sideways page scrolling, and is checked once on Ramees's own phone.
- After one week, actual use is compared with the free limits, especially processing time per run.

## Left to the builder

Database layout, the programming language and libraries (as few as possible), and the exact minutes the timers use. The page follows Fettle's existing colours, font and logo.

## To confirm while building

- That Instagram messages can be read with Meta's Standard Access. Meta says this is enough for an account you own, but warns some features may be limited.
- Which Instagram figure to use for monthly profile visits.
- That each job and page fits the free limit of 10 milliseconds of processing.
- How Ramees gets an email if the updates stop. The dashboard will show a warning either way.
