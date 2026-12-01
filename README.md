# ASTRAD B2B Agency Outlook 2027: questionnaire

A one-page questionnaire for B2B agency leaders. Answers land in a Google Sheet.

- `index.html`: the whole questionnaire (design, questions, logic). No build step.
- `apps-script/Code.gs`: the small Google script that writes each answer into the Sheet.

Live page: **https://pat1994.github.io/astrad-agency-outlook-2027/**

---

## Setup, step by step

You need about 15 minutes and a Google account. No coding.

### 1. Create the Google Sheet

1. Go to [sheets.new](https://sheets.new).
2. Name it **ASTRAD Agency Outlook 2027 – Responses** (click "Untitled spreadsheet" top left).
3. You don't need to add anything. The script creates the `Responses` tab and the header row on the first submission.

### 2. Add the script

1. In the Sheet, open **Extensions → Apps Script**.
2. Delete everything in the editor (`function myFunction() {}`).
3. Open [`apps-script/Code.gs`](apps-script/Code.gs) in this repo, copy all of it, and paste it into the editor.
4. Click the **Save** icon (or Cmd/Ctrl + S).
5. In the function menu next to **Run** (top bar), pick **setup** and click **Run**. Google asks for permission to use Drive (for respondents' photos): choose your account → **Advanced** → **Go to (project name)** → **Allow**. This creates the folder **ASTRAD Agency Outlook 2027 – Photos** next to the Sheet.

### 3. Publish the script as a web app

1. Top right: **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set:
   - Description: `Outlook 2027 v1`
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**. Google asks for permission: choose your account → **Advanced** → **Go to (project name)** → **Allow**. (It's your own script, the warning is standard.)
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfy…/exec`.
6. Paste that URL into a browser tab. You should see **OK**. That means it's live.

> If you change `Code.gs` later: **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**. The URL stays the same.

### 4. Connect the questionnaire to the Sheet

1. In this repo on GitHub, open `index.html` and click the pencil icon (Edit).
2. Find this line (search for `SHEET_ENDPOINT`):

   ```js
   const SHEET_ENDPOINT = "PASTE_APPS_SCRIPT_URL_HERE";
   ```

3. Replace `PASTE_APPS_SCRIPT_URL_HERE` with your Web app URL, keeping the quotes.
4. Click **Commit changes**. The live page updates within about a minute.

Until this is done, the Submit button shows "This form isn't connected yet".

### 5. Host it on GitHub Pages

Already done for this repo (`pat1994/astrad-agency-outlook-2027`, branch `main`, folder `/ (root)`). To do it for a new repo:

1. Create a new repository under `pat1994` and upload `index.html`, `README.md` and the `apps-script` folder.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. After a minute the page is at `https://pat1994.github.io/<repo-name>/`.

### 6. Test it

1. Open `https://pat1994.github.io/astrad-agency-outlook-2027/?ref=test`.
2. Fill in every step with dummy answers and submit.
3. Open the Sheet. A `Responses` tab should have a header row and one row with `test` in the `ref` column.
4. Delete the test row before you send real invitations.

If no row appears: check that the URL in `index.html` ends in `/exec`, that "Who has access" is **Anyone**, and that you deployed a **new version** after any script change.

### 7. Personal links with `?ref=`

Add `?ref=` and a short label to the link in each outreach message. The label is saved in the `ref` column, so you can see which message every answer came from.

```
https://pat1994.github.io/astrad-agency-outlook-2027/?ref=linkedin-jane-doe
https://pat1994.github.io/astrad-agency-outlook-2027/?ref=email-batch-2
https://pat1994.github.io/astrad-agency-outlook-2027/?ref=newsletter-dec
```

Tips:
- Use lowercase, numbers and hyphens only (no spaces, umlauts or `&`).
- Pattern that works well: `channel-firstname-lastname`.
- In a spreadsheet you can build links with `="https://pat1994.github.io/astrad-agency-outlook-2027/?ref="&A2` where `A2` holds the label.
- If someone opens the link, leaves, and comes back later without the `?ref=`, the original label is still remembered on their device.

---

## How it behaves

- **4 steps** after the intro: Channels → Strategy → How agencies work → Advice + About you, then a thank-you screen.
- **Autosave:** every answer is saved in the respondent's browser (localStorage). Closing the tab is fine. Coming back shows a "Continue" button that jumps to the last step. The saved copy is cleared after submitting.
- **Required:** Q1 (every row), Q2, Q9 and all "About you" fields. Missing answers are highlighted and the page scrolls to the first one.
- **Optional text answers:** if left empty, the first click on Next shows "Even one sentence helps". A second click continues.
- **Spam:** a hidden field (`company_fax`) that people can't see. If it's filled, the page shows the thank-you screen but sends nothing, and the script ignores it too.
- **Sending:** the page can't read Google's reply (that's how this no-CORS setup works), so it shows the thank-you screen once the request has gone out. A copy of the submission is kept under `astrad_outlook_last_submission` in the browser until then.
- **Columns:** the script puts each answer in the column whose header (row 1) matches its key. You can reorder, hide or add columns in the Sheet without touching the script; just keep the header names unchanged.
- **Photos:** if someone picks "Name, title, agency and photo", an optional photo upload appears. The page shrinks the photo to at most 1200 px and converts it to JPEG before sending (usually 100–400 KB). The script saves it in the Drive folder **ASTRAD Agency Outlook 2027 – Photos** (private, like the Sheet) and puts the link in the `photo_url` column. If saving fails, that cell says `upload failed: …` and the rest of the answers are still saved.
- **Formula safety:** answers that start with `=`, `+`, `-` or `@` get a leading apostrophe in the Sheet so they're stored as text, not run as formulas.

## Sheet columns

`timestamp, ref, name, title, agency, country, email, quote_permission, photo_url, consent, q1_ctv, q1_display, q1_dooh, q1_audio, q1_video, q1_linkedin, q1_other_social, q1_search, q1_ai_ads, q2_biggest_shift, q3_overrated, q4_testing, q5_ai, q6_client_asks, q7a_ctv_performance, q7b_walled_gardens, q7c_ai_headcount, q7d_platform_fees, q8_attribution, q9_advice, user_agent`

The JSON the page sends uses exactly these keys, plus three that are never written to the Sheet: `company_fax` (the honeypot), `photo_data` (the photo itself, saved to Drive) and `photo_name` (used for the photo's file name). `photo_url` is always filled in by the script, never by the page.
