# Connect the Dwarka TIME timetable

Leave both Vercel variables unset until step 4. The existing manual schedule works on its own. No AI or browser automation is involved.

## 1. Create a dedicated inbox

Use a separate Chrome profile to [create a Google account](https://accounts.google.com/signup) with a new Gmail address. Keep that profile signed in only to the new account. Enable two-step verification. Use this inbox exclusively for schedules. The script's read-only Gmail permission covers that whole account, so never install it on your primary account.

## 2. Forward future schedules

In your **primary** Gmail on a computer, open Settings → See all settings → Forwarding and POP/IMAP (or Forwarding). Add the new address and confirm the link in the dedicated inbox. Leave global forwarding disabled.

Paste this into primary Gmail search and check the results before creating a filter.

```text
from:delhi.dwarka@time4education.com subject:Schedule subject:CAT subject:27
```

Open search options → Create filter → Forward it to → choose the new address → Create filter. Leave delete and archive unchecked so the originals stay in your inbox. All three subject terms must appear as separate words in any order. Leave them unquoted. The script checks the sender and subject before reading the body.

See [Gmail forwarding](https://support.google.com/mail/answer/10957?hl=en) and [Gmail filters](https://support.google.com/mail/answer/6579?hl=en).

## 3. Install the reader in the dedicated account

1. In the dedicated Chrome profile open [Apps Script](https://script.google.com/home) → New project. Replace Code.gs with the full contents of your private TimeSchedule.gs backup. The script is kept outside GitHub. Place a copy in integrations/TimeSchedule.gs to run the optional importer tests.
2. In Project Settings enable showing the appsscript.json manifest. In Editor replace that file with [appsscript.json](appsscript.json) and save. This enables the [advanced Gmail service](https://developers.google.com/apps-script/advanced/gmail). If using a custom Cloud project, also enable Gmail API there.
3. On your Mac run `openssl rand -hex 32` in Terminal. Store the result privately. Use a fresh value, separate from your login and session secret.
4. Under Project Settings → Script properties add only `TIME_SYNC_TOKEN` with the generated value. Keep the project private. Never put the token in the source, URL or chat.
5. Select **syncTime** in the editor and click Run. Check that the account requesting permission is the dedicated one. Authorize read-only Gmail access. The first run records TIME_START_MS and skips all existing emails. Only messages received after this run qualify. Do not forward old emails. A repeat run with zero new rows is normal. A skipped row means the table or date needs checking.
6. In [Triggers](https://developers.google.com/apps-script/guides/triggers/installable) → Add trigger, select syncTime → Time-driven → Minutes timer → Every 30 minutes. Save.
7. Deploy → New deployment → [Web app](https://developers.google.com/apps-script/guides/web). Execute as Me (dedicated account), access Anyone. Deploy and copy the web app URL ending in /exec. Anonymous access lets Vercel call the endpoint without a Google login. The POST handler checks the secret before returning cached date, topic and start minute. It cannot trigger a mailbox search. Opening the URL in a browser sends GET and is not a valid test. If Anyone is unavailable, leave the integration disabled.

## 4. Enable on Vercel

Under the studyupsc project → Project configuration → Environment variables, add both values for production Functions.

| Name | Value |
| --- | --- |
| TIME_SCRIPT_URL | The Google web app URL beginning https://script.google.com/macros/s/ and ending /exec |
| TIME_SYNC_TOKEN | The same random value as step 3, marked secret |

Redeploy the site and reload it. Keep the app's existing login settings. The local preview bypasses cloud functions. The timetable stays empty until the next matching email arrives and syncTime runs. Open Routine and select the class date. For example, a 5:15 PM class reserves **17:00–20:15 IST**. CAT lists the next eight classes. Refresh fetches cached rows. For an immediate mail check run syncTime in Apps Script first.

## Manual forwards

Set `TIME_FORWARDER` in Apps Script project settings under Script properties to the address you forward from. Save the updated TimeSchedule.gs in the existing project and run `syncTime`. Keep `TIME_START_MS` unchanged. The reader accepts inline HTML forwards with FW: or Fwd: and all three subject terms in any order. Messages received before initialization need to be forwarded again.

## Maintenance

- Only the first matching DATE / TOPIC / HO / FM / TIME or DATE / TOPIC / MAT / FM / BATCH TIME table is read. Classes must be within 90 days of the message date. Times are in IST. An updated time for the same date and topic replaces the earlier one. Two separate sessions with identical dates and topics collapse to one.
- A cancellation, renamed topic or moved date needs manual cleanup. Find the matching done_ entry under Script properties by its stored date and topic. Trash the obsolete forwarded message in the dedicated mailbox before deleting its entry, or it will import again. Deleting mail alone does not clear cached rows.
- The schedule lives in Apps Script properties, outside study backups. It never counts as completed study time. A failed refresh leaves existing study data alone. To disconnect, remove the two Vercel variables and redeploy, remove the Gmail filter and trigger, and archive the web app deployment.
