# Living English Tree AI

A Grade 9 English practice prototype about School Life. Add words and sentences to grow leaves and branches. Complete quizzes to water and strengthen the tree.

The questions use the [Türkiye Yüzyılı Maarif Modeli Grade 9 B1.1 Theme 1](https://tymm.meb.gov.tr/ingilizce-dersi/unite/533) subthemes of countries, nationalities, languages, capitals, attractions, activities and celebrations. This is an independent practice project, not an official Ministry of National Education product.

The entry checker recognises a selection of official examples directly. Other words, terms, phrases and sentences go to AI for a relevance check using those examples and a separate supplementary vocabulary list. The reference examples are not the complete official list.

## Using the app

- Add a relevant English word or sentence to grow a leaf and branch. Tap a leaf to review its entry.
- Choose answers in a five-question quiz. Getting at least four right waters the tree once per week and restores 25 health points, up to 100.
- Watering strengthens existing leaves and branches. Quizzes do not create new leaves or branches. Tree health falls by 12 points per elapsed calendar week without watering.
- The learning streak counts consecutive practice days. Progress is saved on the device and can also be saved online.
- When two devices change the same profile, the app combines compatible learning progress. A conflicting reset or nickname change asks you to choose a copy. Offline progress stays on the device until it can be saved.
- Open **Share or restore progress** to copy a private code or load another profile. A person with the code can open that profile.
- The optional leaderboard uses a nickname. Do not enter real names or other personal details.

## Project files

- `public/index.html` contains the browser interface.
- `src/worker.js` contains the Cloudflare Worker.
- `src/learning-days.js`, `src/quiz-progress.js`, `src/learning-sync.js` and `src/learning-entries.js` contain learning helpers. Tests check the matching browser helpers.
- `schema.sql` creates the leaderboard and profile tables used by this version of the Worker.
- `migrations/0001_profiles.sql` adds the profile table to an older database without changing existing rows. It is a smaller migration than the candidate's `0001` and does not include the candidate's additional tables or later migrations.
- `migrations/0002_profile_revisions.sql` adds a revision column for detecting simultaneous saves. It runs once after 0001. A fresh `schema.sql` already includes this column.
- `wrangler.jsonc` holds the existing Worker configuration. Do not run a migration or deploy from this draft.
- `tests/` contains local checks.

## Local checks

To try the app locally, run `npm run preview:local` and open the address printed in the terminal. Press Ctrl+C to stop. This preview uses an in-memory database and simulated AI that accepts every reviewed entry. Its data disappears when the preview stops. Do not enter personal information.

Run `npm run test:entries` to check how the app handles spelling accents, punctuation and repeated entries.

For a Cloudflare local-runtime check, install the development dependencies with `npm install`. The following commands use the dummy database in `wrangler.local-test.jsonc` and the local runtime only.

```sh
npx wrangler d1 execute local-test-only --local --config wrangler.local-test.jsonc --file schema.sql --persist-to .local-test-state
npx wrangler dev --local --config wrangler.local-test.jsonc --persist-to .local-test-state --ip 127.0.0.1 --port 8787
```

With the local Worker running, use another terminal for `npm run test:wrangler-local -- http://127.0.0.1:8787`. This writes fictional test data to the local database. The test configuration has no AI binding. Stop the local server with Ctrl+C.

Use Node.js with built-in web APIs and SQLite. The functional checks were run with Node.js v26.13.1. Run `npm run test:functional` for learning, interface, synchronization and local database checks. Individual checks are available with `npm run test:quiz-order`, `npm run test:quiz-restore`, `npm run test:learning-days`, `npm run test:quiz-watering`, `npm run test:save-status`, `npm run test:curriculum`, `npm run test:database` and `npm run test:sync`.

The UI smoke test uses a simulated browser and services, including a week change while the page stays open. Curriculum relevance tests use a mocked AI response. Database checks use in-memory SQLite. Synchronization tests use a simulated browser and the local Worker with SQLite, covering simultaneous saves, offline reloads and reset conflicts. Full release validation remains outstanding. Score verification and the remaining candidate database changes need separate review and validation. Local tests do not establish that Cloudflare, D1 or Workers AI works live.

### Optional live AI check

This check sends two fictional examples to Cloudflare Workers AI and can incur usage charges. It uses a local Worker with no database binding. It does not deploy the app. A Cloudflare account with Workers AI access is required.

After installing dependencies, sign in with `npx wrangler login`. Then start the local Worker with `npx wrangler dev --config wrangler.live-ai-test.jsonc --ip 127.0.0.1 --port 49368`. In a second terminal run `npm run test:ai-live`. Stop the Worker with Ctrl+C when finished. Keep this separate from the mocked curriculum checks.

## Before any release

Review the privacy notice with the supervising teacher. The candidate migration `0003_entry_verifications.sql` resets existing profile scores and removes a saved JSON field. It is deliberately excluded here. Do not apply it to production. See [the release preparation checklist](RELEASE-READINESS.md) for the backup, rehearsal and approval steps.
