# Live test set-up: self-hosted n8n, Google only

Uses [`workflow-google-only.json`](workflow-google-only.json): the same workflow as `workflow.json`, but team alerts and reminders are **emailed** instead of posted to Slack. Takes about 30–45 minutes the first time, mostly Google Cloud set-up.

> Menu names below are from memory of n8n and Google Cloud and may have changed slightly. If a screen looks different, look for the closest match.

## Before you start
- n8n running and open in your browser (default `http://localhost:5678`)
- A Google account (preferably a test or business account, not your personal one)
- A **team email address** for alerts (can be the same Google account)

---

## Step 1 – Create the Enquiries sheet (5 min)
1. Go to Google Sheets → **Blank spreadsheet**. Name it **Enquiries**.
2. Rename the tab at the bottom to **Enquiries** (double-click "Sheet1").
3. Paste this into cell **A1**, then use **Data → Split text to columns** if it lands in one cell:
   ```
   received_at,name,email,phone,message,assigned_to,status
   ```
   (Or **File → Import** [`enquiries-sheet-template.csv`](enquiries-sheet-template.csv) → "Replace current sheet".)
4. Row 1 must have exactly these 7 headers.

## Step 2 – Let n8n use your Google account (15–25 min)
Self-hosted n8n needs its own Google "OAuth client".

**2a. Google Cloud project**
1. Go to **console.cloud.google.com** → project menu (top left) → **New project** → name it `fettle-n8n` → **Create**, then select it.
2. **APIs & Services → Library**. Search for and **Enable** each of:
   - Google Sheets API
   - Google Drive API (n8n uses it to list your sheets)
   - Gmail API

**2b. Consent screen**
1. **APIs & Services → OAuth consent screen** (may be called "Google Auth Platform → Branding/Audience").
2. User type **External** → app name `Fettle n8n` → your email for support and developer contact → save.
3. Under **Test users** (or **Audience**), **add your own Google address**. Without this, sign-in is blocked.

**2c. OAuth client**
1. In n8n: **Credentials → Add credential → "Google Sheets OAuth2 API"**. Copy the **OAuth Redirect URL** shown (usually `http://localhost:5678/rest/oauth2-credential/callback`). Keep this tab open.
2. In Google Cloud: **APIs & Services → Credentials → Create credentials → OAuth client ID** → type **Web application**.
3. Under **Authorised redirect URIs** → **Add URI** → paste the n8n redirect URL → **Create**.
4. Copy the **Client ID** and **Client secret**.

**2d. Connect in n8n**
1. Back in the n8n credential: paste Client ID and Client secret → **Sign in with Google** → pick your test account → allow. You may see "Google hasn't verified this app": click **Advanced → Go to Fettle n8n**. This is expected for your own private app.
2. Save it as **Google Sheets – Fettle**.
3. Repeat with **Add credential → "Gmail OAuth2 API"**, using the **same** Client ID and secret. Save as **Gmail – Fettle**.

> While the app is in "Testing" mode, Google may expire the sign-in after about 7 days. If a step later fails with an auth error, open the credential and click **Sign in with Google** again.

**Never** paste the client secret into this repo, an email or a chat.

## Step 3 – Import and configure the workflow (5 min)
1. Download [`workflow-google-only.json`](workflow-google-only.json) (open it on GitHub → **Download raw file**).
2. n8n → **Workflows → Add workflow → ⋯ menu → Import from file** → choose the file.
3. Open each node and set:

| Node | Set |
|---|---|
| Log to Enquiries sheet | Credential: *Google Sheets – Fettle*; Document: **Enquiries**; Sheet: **Enquiries** |
| Read enquiries | Same as above |
| Acknowledge enquirer | Credential: *Gmail – Fettle* |
| Email team | Credential: *Gmail – Fettle*; **To:** replace `team@example.com` with your team address |
| Email reminder | Credential: *Gmail – Fettle*; **To:** replace `team@example.com` |
| Normalise enquiry | `assigned_to`: change `Estimator` to a real name |

4. **Save**. Leave it **inactive** for now.

## Step 4 – Run the live test (10 min)
Work through Stage 2 of [TESTING.md](TESTING.md).

**4a. Capture (test URL)**
1. Open the **Enquiry webhook** node → **Listen for test event** (or click **Execute workflow**).
2. From a terminal on a machine that can reach n8n, run:
   ```bash
   scripts/send-test-enquiry.sh you@example.com http://localhost:5678 test
   ```
   Use your own address. The script sends one enquiry with an email, then asks you to listen again before sending one without.
3. Check:
   - [ ] Two new rows in the Enquiries sheet, `status = new`
   - [ ] Acknowledgement email in your inbox (first enquiry only)
   - [ ] Two "New enquiry" emails at the team address; the second says **NO EMAIL, please phone**

**4b. Follow-up reminder**
1. In the sheet, change the first test row's `received_at` to two days ago, e.g. `2026-12-17T09:00:00Z`.
2. In n8n, click the **Every hour** node → **Execute step** (or execute the workflow from it).
3. - [ ] A "Reminder: enquiry from Test Customer…" email arrives
4. Set that row's `status` to `contacted`, run again → - [ ] no new reminder for it

**4c. Error alert**
n8n does not alert anyone by default.
1. Create a small workflow: **Error Trigger** → **Gmail** (send to the team address, subject `n8n workflow failed`, body `{{ $json.workflow.name }} – {{ $json.execution.error.message }}`). Save it.
2. In the lead-response workflow: **⋯ → Settings → Error workflow** → choose it → save.
3. To test: temporarily set **Log to Enquiries sheet** to a sheet name that doesn't exist, send one test enquiry with the production URL (step 5), and check the failure email arrives. Then set the sheet name back.

## Step 5 – Go live
1. Toggle the workflow **Active**.
2. Production URL: `http://<your-n8n-address>/webhook/fettle-enquiry`. Test once with:
   ```bash
   scripts/send-test-enquiry.sh you@example.com http://localhost:5678 prod
   ```
3. **For a real website form,** n8n must be reachable from the internet over HTTPS, not just `localhost`. That means a server or tunnel with a domain and `WEBHOOK_URL` set in n8n's settings. Treat this as a separate step.
4. Take a screenshot of the workflow canvas, add it to `README.md`, tick off TESTING.md and close issue #5.

## If something goes wrong
| Symptom | Likely cause |
|---|---|
| `404` from the test URL | You didn't click **Listen for test event** first, or the path isn't `fettle-enquiry` |
| `404` from the production URL | Workflow not **Active** |
| "Access blocked" when signing in to Google | Your address isn't added as a **Test user** (step 2b) |
| `redirect_uri_mismatch` | The redirect URI in Google Cloud doesn't exactly match the one n8n shows |
| Sheet step can't find the document | Google Drive API not enabled, or wrong account connected |
| Rows appear in wrong columns | Row 1 headers don't exactly match the 7 names in step 1 |

Send the error text from n8n's **Executions** list for help.
