# Living English Tree AI

A Grade 9 English practice prototype about School Life. Add words and sentences to grow leaves and branches. Complete quizzes to water and strengthen the tree.

The questions use the [Türkiye Yüzyılı Maarif Modeli Grade 9 B1.1 Theme 1](https://tymm.meb.gov.tr/ingilizce-dersi/unite/533) subthemes of countries, nationalities, languages, capitals, attractions, activities and celebrations. This is an independent practice project, not an official Ministry of National Education product.

The entry checker recognises a selection of official examples directly. Other words, terms, phrases and sentences go to AI for a relevance check using those examples and a separate supplementary vocabulary list. The reference examples are not the complete official list.

## Using the app

- Add a relevant English word or sentence to grow a leaf and branch. Tap a leaf to review its entry.
- Choose answers in a five-question quiz. Getting at least four right waters the tree once per week and restores 25 health points, up to 100.
- Watering strengthens existing leaves and branches. Quizzes do not create new leaves or branches. Tree health falls by 12 points per elapsed calendar week without watering.
- The learning streak counts consecutive practice days. Progress is saved on the device and can also be saved online.
- Open **Share or restore progress** to copy a private code or load another profile. A person with the code can open that profile.
- The optional leaderboard uses a nickname. Do not enter real names or other personal details.

## Project files

- `public/index.html` contains the browser interface.
- `src/worker.js` contains the Cloudflare Worker.
- `src/learning-days.js` and `src/quiz-progress.js` contain progress helpers. Tests check the matching browser helpers.
- `schema.sql` creates the leaderboard and profile tables used by this version of the Worker.
- `migrations/0001_profiles.sql` adds the profile table to an older database without changing existing rows. It is a smaller migration than the candidate's 0001 and does not include the candidate's additional tables or later migrations.
- `wrangler.jsonc` holds the existing Worker configuration. Do not run a migration or deploy from this draft.
- `tests/` contains local checks.

## Local checks

Use Node.js with built-in web APIs and SQLite. The functional checks were run with Node.js v26.13.1. Run `npm run test:functional` for learning, interface and local database checks. Individual checks are available with `npm run test:quiz-order`, `npm run test:quiz-restore`, `npm run test:learning-days`, `npm run test:quiz-watering`, `npm run test:save-status`, `npm run test:curriculum` and `npm run test:database`.

The UI smoke test uses a simulated browser and services, including a week change while the page stays open. Curriculum relevance tests use a mocked AI response. Database checks use in-memory SQLite. Full release validation remains outstanding. Profile synchronization, score verification and the remaining candidate database changes need separate review and validation. Local tests do not establish that Cloudflare, D1 or Workers AI works live.

## Before any release

Review the privacy notice with the supervising teacher. The candidate migration `0003_entry_verifications.sql` resets existing profile scores and removes a saved JSON field. It is deliberately excluded here. Do not apply it to production. See [the release preparation checklist](RELEASE-READINESS.md) for the backup, rehearsal and approval steps.
