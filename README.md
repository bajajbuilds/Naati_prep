# CCL Prep

Practice for the NAATI Credentialed Community Language (CCL) test: a different two-dialogue test every time, a score out of 90, a study plan for the test date, and a method for every kind of segment. All 55 languages in NAATI's list can be chosen.

- `npm run dev` starts the site. `npm run build` builds it. Vercel deploys every push to `main`.
- `npm run check` checks segment length, the balance of the two languages, language files and recordings.
- After changing dialogues, languages or recordings, run `node scripts/build-index.mjs`.

## Content

`src/content/dialogues.js` has the dialogues, one line for each segment: speaker, kinds of difficulty, English, and the pieces of meaning that are marked. All of it is original, because NAATI's own material is copyrighted.

`src/content/lang/<code>.js` has the other side of the dialogues, line for line. **To add a language**, copy `hi.js`, start each dialogue with `@number`, and write one line for each segment: what the person says for `L`, a good interpretation for `E`. A language with two or more dialogues gets complete tests. A language without a file gets the English speaker's lines only. The languages were written by AI and have not been checked by native speakers.

## Recordings

`public/audio/en` and `public/audio/<code>`. Languages without recordings use the voice on the person's device, or show the line to read when there is none. Voices are chosen in `scripts/voices.json`, only from voices with a licence that clearly allows this use.

    pip install -r scripts/requirements.txt
    node scripts/dump-audio.mjs hi jobs.json
    python scripts/make_audio.py jobs.json public/audio <folder with the models>

Kokoro (Apache 2.0): English, Hindi, Mandarin and others. Piper voices: Nepali (Google, CC BY-SA 4.0), Urdu (Fasih, MIT), Vietnamese (VAIS1000, CC BY 4.0), others CC0.

## Score

NAATI publishes the pass mark (63 of 90, at least 29 in each dialogue) but not the cost of each error. The amounts in `src/lib/scoring.js` are our estimate, and the site says so.

## Results, notes, pause and the home page

- A test is saved by itself once every segment is marked (`saveAttempt` in `src/lib/store.js`). If more than half of the segments were not answered, the person decides. The date is the key of a result, and `edited` decides which version wins when two devices changed it. Notes and scores go to the account. The marks of each segment stay in the browser.
- Unfinished tests are kept under `open` in the same storage, and their recordings in IndexedDB (`src/lib/clips.js`). They are saved after every step, so a closed page loses at most the current segment. A pause keeps the exact time left, and the interrupted segment starts again.
- `src/lib/summary.js` makes the sentences and chart data for the home page and the results page. `src/components/Charts.jsx` draws them.

## Accounts and email

As on the IELTS site: no passwords, the link in the email is the key, and only a hash of it is stored. `api/account.js` uses Upstash Redis (`KV_REST_API_URL`, `KV_REST_API_TOKEN`; the database is shared with the IELTS site, so every key starts with `naati:`) and Gmail (`GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD`; `GMAIL_SENDER` is read for either). Without these settings the site works, and plans stay in the browser. A changed setting takes effect only after the next deployment. `GET /api/account` then says whether accounts and emails are on. `api/mail.js` also sends the sign-in codes of Bolo Ji (bajajbuilds/bolo-ji), so removing this site or its Gmail settings stops new sign-ins there.

## Vocabulary

- `src/content/words.js` holds the English terms and their meanings by topic. `src/content/words/<code>.js` holds one language: one line for each topic, in the same order, with `|` between the words. Add terms only at the end of a topic, because saved progress uses the position (`health.3`). `scripts/check-content.mjs` checks the length of every line.
- A language without a file still works: people see the English terms and add their own words. No list has been checked by a native speaker yet.
- What somebody knows is kept under `words:<language>` in the browser (`src/lib/store.js`) and goes to the account with the results. A word that was right comes back after 1, 3, 7, 16 and 35 days (`src/lib/words.js`). A quiz is saved as a result with the id `words-<topic>`.

## Flashcards and reminders

- `/cards` has a morning and an evening set (10, 20 or 30 cards), and a deck for each topic, for the dialogue lines and for the test tips. `src/lib/cards.js` makes the cards from the word lists, the dialogues, `src/content/examples.js` ("Word in use") and the tips in `learn.js`.
- Progress is kept with the words (`health.3`, `line.7-2`, `tip.num`) and follows the account. A finished set is a result with the id `cards-<set>`. An unfinished set stays on the device.
- Reminders use web push. An iPhone allows them only after the site was added to the Home Screen (iOS 16.4 or later). They need no account: `api/push.js` stores the device's push address, language, time zone and times in Redis (`naati:push`).
- Vercel calls `api/remind.js` every 15 minutes ("schedules" in `vercel.json`). Each reminder goes out once a day. It stops after 21 days without a visit, and is deleted after 90 days or when the push service says that the device is gone.
- The signing keys are made on first use and kept in Redis (`naati:push:keys`). If they are deleted, everybody has to turn the reminders on again.
- `GET /api/push` shows when the schedule last ran (`ran`).
