# Connect the Dwarka TIME timetable

Leave both Netlify variables unset until step 5. The existing manual schedule works on its own. No AI or browser automation is involved.

## 1. Create a dedicated inbox

Use a separate Chrome profile to [create a Google account](https://accounts.google.com/signup) with a new Gmail address. Keep that profile signed in only to the new account. Enable two-step verification. Use this inbox exclusively for schedules. The script's read-only Gmail permission covers that whole account, so never install it on your primary account.

## 2. Forward future schedules

In your **primary** Gmail on a computer, open Settings → See all settings → Forwarding and POP/IMAP (or Forwarding). Add the new address and confirm the link in the dedicated inbox. Leave global forwarding disabled.

Paste this into primary Gmail search and check the results before creating a filter.

```text
from:delhi.dwarka@time4education.com subject:"DW-Schedule CAT 27 BATCH-WEEKDAY"
```

Open search options → Create filter → Forward it to → choose the new address → Create filter. Leave delete and archive unchecked so the originals stay in your inbox. Gmail's phrase search can also match longer subjects. The script checks the full subject and sender before loading any body. A changed subject will need a new rule and parser configuration.

See [Gmail forwarding](https://support.google.com/mail/answer/10957?hl=en) and [Gmail filters](https://support.google.com/mail/answer/6579?hl=en).

## 3. Bring over older emails once

The filter only forwards new arrivals. Search with the same query. For each old timetable open the individual message, click Forward, and choose Edit subject from the arrow beside the recipient. Address it to the dedicated inbox. Use this exact subject, changing the final date to the **original email date** in IST, not the class date.

```text
DW-Schedule CAT 27 BATCH-WEEKDAY | 2026-12-26
```

Keep the forwarded sender line and HTML table intact. Use normal rich-text forwarding, one message at a time. Do not forward as an attachment. Send from the exact primary address in step 4. This dated subject lets the parser infer the class year even for older emails and December–January schedules.

## 4. Install the reader in the dedicated account

1. In the dedicated Chrome profile open [Apps Script](https://script.google.com/home) → New project. Replace Code.gs with the full contents of [TimeSchedule.gs](TimeSchedule.gs).
2. In Project Settings enable showing the appsscript.json manifest. In Editor replace that file with [appsscript.json](appsscript.json) and save. This enables the [advanced Gmail service](https://developers.google.com/apps-script/advanced/gmail). If using a custom Cloud project, also enable Gmail API there.
3. On your Mac run `openssl rand -hex 32` in Terminal. Store the result privately. Use a fresh value, separate from your login and session secret.
4. Under Project Settings → Script properties add `PRIMARY_EMAIL` with your original Gmail address and `TIME_SYNC_TOKEN` with the generated value. Keep the project private. Never put the token in the source, URL or chat.
5. Select **syncTime** in the editor and click Run. Check that the account requesting permission is the dedicated one. Authorize read-only Gmail access. Look for Imported rows in the execution log. A repeat run with zero new rows is normal. A skipped row means the table or date needs checking.
6. In [Triggers](https://developers.google.com/apps-script/guides/triggers/installable) → Add trigger, select syncTime → Time-driven → Minutes timer → Every 30 minutes. Save.
7. Deploy → New deployment → [Web app](https://developers.google.com/apps-script/guides/web). Execute as Me (dedicated account), access Anyone. Deploy and copy the web app URL ending in /exec. Anonymous access lets Netlify call the endpoint without a Google login. The POST handler checks the secret before returning cached date, topic and start minute. It cannot trigger a mailbox search. Opening the URL in a browser sends GET and is not a valid test. If Anyone is unavailable, leave the integration disabled.

## 5. Enable on Netlify

Under the studyupsc project → Project configuration → Environment variables, add both values for production Functions.

| Name | Value |
| --- | --- |
| TIME_SCRIPT_URL | The Google web app URL beginning https://script.google.com/macros/s/ and ending /exec |
| TIME_SYNC_TOKEN | The same random value as step 4, marked secret |

Redeploy the site and reload it. Keep the app's existing login settings. The local preview bypasses cloud functions. On the live site, open Calendar → 30 December 2026. With the example email imported, expect **OMET Question Types, 17:00–20:15 IST**. A dot marks class dates. CAT lists the next eight classes. Refresh fetches cached rows. For an immediate mail check run syncTime in Apps Script first.

## Maintenance

- Only the first matching DATE / TOPIC / HO / FM / TIME table is read. Classes must be within 90 days of the message date. Times are in IST. An updated time for the same date and topic replaces the earlier one. Two separate sessions with identical dates and topics collapse to one.
- A cancellation, renamed topic or moved date needs manual cleanup. Find the matching done_ entry under Script properties by its stored date and topic. Trash the obsolete forwarded message in the dedicated mailbox before deleting its entry, or it will import again. Deleting mail alone does not clear cached rows.
- The schedule lives in Apps Script properties, outside study backups. It never counts as completed study time. A failed refresh leaves existing study data alone. To disconnect, remove the two Netlify variables and redeploy, remove the Gmail filter and trigger, and archive the web app deployment.
