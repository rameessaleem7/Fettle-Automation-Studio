# Fettle: plan to get the right leads

Written 2026-12-08. Nothing here has been run. Items marked VERIFY are my understanding and need checking before you rely on them.

## 0. Free-only rule (added 2026-12-09)

Rule: the lead run must cost nothing. No paid call (Firecrawl, Composio, TinyFish, Scavio beyond its free credits, lead-data providers) is made without your explicit approval and a stated price first.

Already spent before this rule, for transparency: about 34 Firecrawl credits (the Facebook/Instagram searches and three page reads). Nothing else was paid for that I know of.

Free stack:

| Step | Free route | Limit or catch |
|---|---|---|
| Care leads | CQC downloadable directory spreadsheets under the Open Government Licence. They cover all CQC-regulated places in England, with registered managers and bed numbers. Filter to Essex and Norfolk postcodes locally. Credit CQC as the source. | The directory is mid-migration, so some files are delayed and some locations show "Not Rated" ([CQC](https://cqc.org.uk/about-us/transparency/using-cqc-data)) |
| Company check | Companies House API with a free key. Default limit is 600 requests per 5 minutes per key ([Companies House rate limiting](https://developer-specs.company-information.service.gov.uk/guides/rateLimiting)) | I found no official page stating the key is free; a third-party guide says registration is free. Confirm on the developer hub |
| Other segments | Public registers searched by hand (GDC, HCPC, SRA, FCA, Propertymark) and Google Maps searches | Slower, manual, VERIFY each register's reuse terms |
| Scoring, dedupe, CSV | Scripts run locally in this session | None |
| Social pages | Manual search or the free web search I have here | Slower and less accurate than the paid searches |
| Drafts, tracking | Gmail drafts and Google Sheets | None |
| Scavio | Use only the 50 one-time free credits, no card, no plan | Gone after about 50 requests |

Access blocker I just hit: from this sandbox I cannot reach cqc.org.uk, the Companies House API or data.gov.uk (all returned no response). So either you download the CQC file and add a Companies House key, or the environment's network allowlist is extended to those hosts. The free-only cost stays the same either way. Hosts to allow would be the three above; I have not requested this.

What changes with free-only: it is slower and more manual, coverage per segment is lower, and owner names and social pages need human checks. The cost per lead becomes your hours, not credits.

## 0b. Best-leads top 20 (supplied 2026-12-11, kept as supplied)

File: `best-leads-top20.csv`. I did not create or check this list; it is stored exactly as you gave it. Observations from reading it against the other files:
- 9 of the 20 are already in `pilot-leads-suffolk-2026-12.csv` (Ocala, Sunflower, Above & Beyond, Eden Brook, Safe and Sound, Christies, TrueArk, Primary Home Care, Alpha Physiotherapy). Merge by company, not by row, to avoid duplicates.
- Only 4 are in the Essex focus (Eden Brook in Chelmsford, Prime Care Domiciliary Essex and Holland Landscapes in Colchester, Bay View Dental in Clacton). Most are Suffolk, and Stanton and Stubbs is near Diss.
- The list has no entity-type, email, TPS/CTPS or compliance columns. Two decision makers are "Partner" (Fairhurst Menuhin, Holland Landscapes), which may mean a partnership. That would put them on the no-cold-email side, VERIFY.
- The decision-maker roles come from the sheet's column; I have not confirmed them against the websites.

## 0a. Free CQC care pilot, Chelmsford and Brentwood (run 2026-12-09, cost: nothing)

File: `care-chelmsford-brentwood-cqc-2026-12.csv`. Source: CQC care directory dated 2 Dec 2026 (Open Government Licence; contains CQC data, acknowledged as required).

Method: downloaded the free directory CSV (about 57,000 locations), kept homecare, residential, nursing and supported-living services in postcodes CM1-CM3 (Chelmsford) and CM13-CM15 (Brentwood), merged by provider, then scored each provider.

Result:
- 147 care locations, merged into 134 providers (no duplicate providers).
- Tier A (score 5 of 5): 47. Tier B: 65. Tier C: 1. Parked as large groups (more than 10 CQC locations nationally): 21.
- Score: size (2 points if 3 or fewer CQC locations, 1 if 10 or fewer), corporate-looking name (1), website (1), phone (1). This is a screening heuristic I made up, not a tested predictor of who buys.
- Phones come from CQC with a leading 0 added. A leading-0 fix could be wrong on odd formats, so spot-check before dialling.

Caveats, checked in the output:
- The score cannot see franchises or brand sites. For example Anaisa Services (Percurra), Adajour (Sunbear Care) and Brentwood Homes (Brookvale) use a parent brand's website, so "owner-run" is not confirmed.
- Two Tier A providers (Brisca Healthcare, First Stop Recruitment Services) have recruitment-agency websites. Check they are really care providers before outreach.
- 5 providers have no corporate-looking name (Francis Kirk, Marillac Neurological Care Centre, The Croll Group, Outlook Care, Livability) and are flagged for entity checks; one is a charity. Individuals and partnerships need consent for email.
- The file has no owner names, emails or Companies House numbers. Those are still open.
- Only Eden Brook Home Care overlaps with your earlier Suffolk list; keep one row per provider when merging.

Suggested pilot batch: the first 20 Tier A providers in the CSV (Ablecross through First Stop Recruitment). Next steps, all free: get your Companies House key, then confirm number, type and status and read officers; find the registered manager or owner on each website; run TPS/CTPS on phone numbers; then draft emails for limited companies only.

## 1. What the pilot list shows (15 leads, `pilot-leads-suffolk-2026-12.csv`, kept as supplied)

- 12 of 15 are Care. 1 dentist, 1 physio, 1 solicitor. Tier A: 6. Tier B: 9.
- Almost all are Ipswich/Suffolk (01473, 01284, 01728, 01379) plus a few Essex. That is useful: one industry in one area makes reply comparison clean.
- 9 of 15 have a named contact. 6 do not.
- 2 have no email (Safe and Sound, Shaftesbury House). Wayman & Long is marked "Do not cold email" (partnership).
- 3 have no company number: PentaCare, Primary Home Care, Shaftesbury House. TrueArk's number came from third-party sites.
- Duplicate account: Spring Lodge and Kingsley Home Care Diss share company number 06499955. Contact the Kingsley group once.
- Not yet done on any row: mailbox test, TPS/CTPS check, any outreach (stage dates are empty).
- Size fit is unconfirmed for Christies Care (also works in Jersey and South Africa) and Shaftesbury House (large group, probably too big).

## 1a. Target geography (updated 2026-12-08)

Priority 1, Essex (main target). Work through in this order, finishing a town's validated list before opening the next:
1. Chelmsford, Brentwood (named by you).
2. Colchester, Southend-on-Sea, Basildon, Braintree/Witham, Harlow, Maldon, Billericay.
3. Other towns once the first two tiers hold up: Clacton, Rayleigh/Wickford, Epping/Loughton, Saffron Walden, Grays/Thurrock. (Southend and Thurrock are separate councils but are Essex in everyday terms; confirm you want them in.)

Priority 2, Norfolk (smaller share): Norwich first, then King's Lynn, Great Yarmouth and Thetford only if Norwich performs. Suggested split: about 80% Essex, 20% Norfolk, until you have reply data.

Fit of the existing 15 leads (UK phone area codes are a weak guide, so check each address):
- Probably in the new focus: Dedham Dental (01206, Colchester area, Essex) and Eden Brook Home Care (01245, Chelmsford area).
- Suffolk, so outside the new focus: most of the rest (01473 Ipswich, 01284 Bury St Edmunds, 01728, 01379, 01787). Keep them as a separate "Suffolk, parked" batch rather than deleting them.

How this changes sourcing:
- Run every source by town: Google Maps or CQC search by town and industry, then match the Companies House registered address to the target postcodes (CM Chelmsford, CM13-14 Brentwood, CO Colchester, SS Southend/Basildon, NR Norwich; CM also covers Harlow, Braintree and Maldon). VERIFY the postcode areas on the Royal Mail finder.
- Add `town`, `county` and `postcode` columns to the lead sheet so reply rates can be compared by town.
- Within Essex, compare industries before spreading wider: care and dental have a regulator register (CQC, GDC), which makes them the cheapest to validate.

## 1b. Priority segments (your list of 12, added 2026-12-09)

The order below is my judgement from how cheaply a segment can be validated and how likely its owners are to be sole traders (who carry the highest consent risk for email). It is not based on measured data. Your point that these segments have "a fast return on automation" is an assumption I cannot verify; the pilot should test it.

| Wave | Segment | Usual entity types (my understanding, VERIFY) | Best source to validate | Deck today |
|---|---|---|---|---|
| 1 | Care homes, domiciliary care, supported living | Mostly limited companies | CQC register, Companies House | Care: yes. 12 leads already |
| 1 | Dentists, physio, private and aesthetic clinics | Limited companies common | GDC, HCPC, CQC (where regulated), Companies House | Dentist, physio: yes. Aesthetic: no |
| 1 | Accountants, bookkeepers, tax advisers | Mix of limited, LLP and sole | Professional body directories (ICAEW, ACCA, AAT), Companies House | Accountants: yes |
| 1 | Estate agents, letting agents, property managers | Mostly limited | Propertymark and redress-scheme lists, Companies House | Estate agents: yes. Lettings and property management: no |
| 1 | Recruitment and staffing | Mostly limited | Companies House by SIC code, Google Maps | None |
| 2 | Solicitors, conveyancers, small law firms | Partnerships, LLPs, limited | SRA register | Solicitors: yes. Partnerships: no cold email (as in your Wayman & Long row) |
| 2 | Financial advisers | Mix | FCA register (regulated; keep messaging cautious) | None |
| 2 | Cleaning, facilities management, security | Mostly limited | Companies House, SIA register for security | None |
| 2 | Garages, MOT centres, driving schools, vehicle repair | Mix of limited and sole | Google Maps, Companies House | None |
| 2 | Wholesale, distribution, logistics, small manufacturing | Mostly limited | Companies House by SIC code | None |
| 3 | Trades: plumbers, electricians, heating, roofers, builders, landscapers | Many sole traders | Google Maps, Companies House, trade registers (Gas Safe, NICEIC) | Plumbers, electricians, landscapers: yes. Heating, roofers, builders: no |
| 3 | Hair, barbers, beauty, spas, personal trainers | Many sole traders | Google Maps, Instagram and Facebook | None |
| 3 | Restaurants, cafes, takeaways, catering, venues | Mix | Google Maps, local-authority food-hygiene ratings (VERIFY open data) | None |

How to run it:
- **Wave 1 first.** All five are likelier to be limited companies with a public register, so validation is cheaper and more leads survive the compliance gate.
- **Wave 3 last.** Sole traders need consent for email, so these segments probably need a phone route (with TPS screening) or inbound methods such as content and referrals. Landlords as individuals are excluded from cold email.
- **First batch size.** About 10 validated leads per Wave 1 segment in Chelmsford and Brentwood gives about 50 leads. That tests sourcing cost and data quality. It is too small to say which segment or deck replies best. For that you need several hundred sends.
- **Deck gaps.** Nine of the segments you listed have no deck. Build new decks only for Wave 1 segments that prove out, starting with recruitment. Vets have decks but are not in your new list, so I have parked them.
- **Sheet change.** Add a `segment` column using the 13 rows above, plus `wave`, so results can be compared by segment as well as by town.

## 2. What "right lead" means (written down, so every lead is scored the same way)

Hard gates (fail any one and the lead is not contacted):
1. UK, in one of the 10 industries.
2. Legal entity confirmed on Companies House (or the regulator's register for partnerships).
3. Lawful contact route confirmed (see section 5).
4. Not already on the list (dedupe on company number, then on website domain).
5. Not on the opt-out/suppression list.

Score (0-2 each, total 0-10), used to set Tier A/B:
- Owner-run or small (roughly under 50 staff; confirm from the website or Companies House accounts).
- Named decision maker found and role confirmed.
- Visible manual-process sign (contact form only, no online booking, paper forms, "call to arrange").
- Reachable (published email or phone that answered).
- Local to the pilot area.

Tier A means score 8 or more and all gates passed. Tier B means 5 to 7. Below 5, drop.

## 3. Where each piece of data comes from

| Need | Source | Status |
|---|---|---|
| Company existence, type, number, officers, accounts size | Companies House (free public data/API) | VERIFY terms and rate limits |
| Care provider list, operator, registered manager | CQC register | VERIFY it lists the manager name and allows reuse |
| Find more businesses by town and industry | Scavio (Google Maps) or Firecrawl/TinyFish | Untested, see section 4 |
| Visible manual-process signs | Scavio Google search or Firecrawl scrape of the site | Untested |
| Named owner or director | Companies House officers plus the website team page | Manual check on a sample |
| Email | Published address first. Paid lookup only if no published route | Paid lookup not trialled |
| Phone screening | TPS/CTPS register | Needed before any call |
| Facebook and Instagram pages | Web search `"<name>" <town> Facebook Instagram` (2 Firecrawl credits per search), then confirm against the link on the business's own website | Tested on 15 leads, see below |
| Companies House search by registered address, SIC code and status | Firecrawl library provider `find-and-update-company-information-service-gov-uk`, capability `companies/advanced_search` | Listed, not run; check price and limits |

Social-page test (2026-12-08, 15 searches, 2 credits each, so 30 credits): Facebook found for 12 of 15 leads and Instagram for 5 of 15. Matches rest on name plus town in the result text, and are not yet confirmed against each business's own website links. Two cautions from the test:
- A name-only search for Dedham Dental returned a US practice. Always include the town and, where known, the group or website domain.
- Some pages are group-level (Kingsley, Carholme), not branch-level. The sheet's `social check` column records which.
- Instagram posts sometimes appear without a confirmed profile handle, so the handle is left blank rather than guessed.

## 4. Where Scavio fits

What I read on scavio.dev:
- It is a scraper API returning structured JSON from Google, Google Maps, LinkedIn, Instagram, Yelp, Indeed and others.
- It has an MCP server and an n8n integration.
- Pricing shown: 50 free credits on signup, no card; Hobby $15/month for 3,000 credits; Project $30/month for 10,000. Pay-as-you-go is $0.01 per credit with a 2,500 minimum. The page says 1 credit per request. Check per-endpoint costs, because the page may simplify.

My view of its use for you:
- Good fit: discovery (Google Maps by industry and town) and cheap, repeatable site checks.
- Not a fit: verified emails or owner contact details. It returns what platforms show publicly, so it does not replace Companies House or the TPS/CTPS check.
- LinkedIn through a scraper may breach LinkedIn's terms and creates personal-data duties. VERIFY before using it, and prefer the company website and Companies House for names.
- I have not signed up or called it. Not run, not verified.

Test before paying (uses the 50 free credits only):
1. Ten Google Maps searches for "domiciliary care Ipswich" (and neighbouring towns). Keep the results only if they give name, website and phone.
2. Compare the results against your 12 care rows. If it finds most of them, sourcing works. If it finds few, use CQC as the primary source.
3. Record credits used per useful new lead.

## 5. Compliance gate (before any message)

My understanding, VERIFY with the ICO or a solicitor:
- Email to a limited company may be allowed on a legitimate-interests basis with sender identity and an easy opt-out. Sole traders and some partnerships are treated as individuals and need consent.
- Calls to numbers need TPS/CTPS screening. Your sheet already shows this as not done.
- Generic role inboxes such as info@ are usually company addresses, but check each against the entity type.
- WhatsApp and DMs: no permission recorded in any row. Treat as off until checked. The Facebook and Instagram columns are for research (checking activity and manual-process signs), not a licence to message.
- Keep a suppression list and honour opt-outs on the day received.

## 6. Pipeline, in order, with a stop point at each stage

1. **Source**: CQC and Google Maps results into a "raw" tab. Do no outreach from raw.
2. **Validate**: Companies House number and status, entity type, domain, duplicates. Flag anything unconfirmed.
3. **Qualify**: score each lead, set the tier, record the evidence link and date.
4. **Contact route**: email, phone or form. Apply the compliance gate. Mark "Do not cold email" where needed, as you already do.
5. **Draft**: one short message plus the matching 2-slide deck, as a Gmail draft. Review each draft before sending.
6. **Send, then follow up**: stage 1, stage 2, stage 3 dates. Stop after the third.
7. **Log**: reply, outcome, next action, opt-out. Update weekly.

## 7. Automation, in the order to build it

1. Do steps 2 to 4 by hand for the 15 existing leads. Fix the open items from section 1 first.
2. Add Sheet validation: dropdowns for stage and route, a duplicate-company-number check, and a rule that stage 1 cannot be filled unless TPS/CTPS and the route gate are complete.
3. Automate sourcing and site checks (Scavio or Firecrawl) once the manual version works.
4. Automate draft creation in n8n. Sending stays manual until the reply handling is working.

## 8. Metrics (set your own baselines, I have no verified benchmarks)

- Per stage: sourced, validated, qualified, contacted, replied, positive reply, call booked, call held.
- Quality: share of leads passing the gates, bounce rate, wrong-name rate, duplicate rate.
- Cost: tool credits and hours per validated lead, then per booked call.
- Speed: days from sourcing to first contact.
- Compliance: opt-outs and complaints (target zero).

## 9. Next 10 working days

1. Days 1-2: resolve the list's open items (company numbers, operators, roles, size). Run the TPS/CTPS check on the phone numbers you may call.
2. Days 2-3: run the Scavio free-credit test and a CQC pull for the same area.
3. Days 3-5: grow the list to about 50 validated and scored leads, starting with Chelmsford and Brentwood, then Colchester and Southend, then a Norwich batch of about 10. Care first; use the other industries only for tests.
4. Days 5-7: send the first batch of stage 1 drafts, reviewed by hand.
5. Days 8-10: follow-ups, then review replies and cost per validated lead.

## 10. Decisions for you

- Care first, confirmed? (My recommendation: yes. It is 12 of your 15 leads and one geography.)
- Which channels are you willing to use: email only to start? (Recommended.)
- Is a lead ever contacted before the TPS/CTPS and route checks are done? (Recommended: never.)
