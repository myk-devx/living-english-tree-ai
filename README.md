# Living English Tree AI

A Grade 9 English practice prototype about School Life. Answer a five-question quiz or add a word to grow a tree. Quiz leaves can be revisited to refresh them, and a weekly quiz result can restore tree health.

The questions use the [Türkiye Yüzyılı Maarif Modeli Grade 9 B1.1 Theme 1](https://tymm.meb.gov.tr/ingilizce-dersi/unite/533) subthemes of countries, nationalities, languages, capitals, attractions, activities and celebrations. This is an independent practice project, not an official Ministry of National Education product or an exhaustive vocabulary list.

## Using the app

- Start a quiz and select an answer. Read the short feedback, then continue.
- A new correct quiz answer grows a leaf. Practising it again refreshes that leaf. Quiz leaves fade after full weeks without practice.
- Add a relevant English word or sentence to grow another leaf. Tap leaves to review them.
- The learning streak counts consecutive days with practice. Completing a weekly quiz with at least four correct answers can water the tree once that week.
- Progress is saved on the device and can also be saved online. Open **Share or restore progress** to copy a private code or load another profile. A person with the code can open that profile.
- The optional leaderboard uses a nickname. Do not enter real names or other personal details.

## Project files

- `public/index.html` contains the browser interface.
- `src/worker.js` contains the Cloudflare Worker.
- `src/learning-days.js`, `src/quiz-progress.js` and `src/quiz-practice.js` contain progress helpers. The browser has matching small helper blocks checked by tests.
- `schema.sql` creates only the leaderboard table. The Worker also uses a profiles table, so this file alone does not set up a fresh database.
- `wrangler.jsonc` holds the existing Worker configuration. Do not run a migration or deploy from this draft.
- `tests/` contains local checks.

## Local checks

Use a current Node.js version with built-in web APIs. Run `npm run check` for the repository checks. Individual focused checks are available with `npm run test:quiz-order`, `npm run test:quiz-restore`, `npm run test:learning-days`, `npm run test:quiz-practice` and `npm run test:save-status`.

This draft is incomplete. The legacy runtime smoke test still needs an updated browser simulation. The full check has not passed. Profile synchronization, score verification and the candidate database changes need separate review and validation. Local tests do not establish that Cloudflare, D1 or Workers AI works live.

## Before any release

Review the privacy notice and the intended sharing experience with the supervising teacher. The candidate migration `0003_entry_verifications.sql` resets existing profile scores and removes a saved JSON field. Do not apply it to production. First make and verify a backup on an isolated database, rehearse the change there, review the effects on existing scores and agree on a recovery plan. Production changes require explicit approval.
