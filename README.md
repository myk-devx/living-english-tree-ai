# Living English Tree AI

A Grade 9 English practice project about School Life. Add relevant words, terms, phrases or sentences to grow leaves and branches. Quizzes water and strengthen the growth already on the tree. Quizzes never add leaves or branches.

The practice material follows the [Türkiye Yüzyılı Maarif Modeli Grade 9 B1.1 Theme 1](https://tymm.meb.gov.tr/ingilizce-dersi/unite/533) topics of countries, nationalities, languages, capitals, attractions, activities and celebrations. This independent project is not an official Ministry of National Education product. A selection of official examples is recognised directly. Other entries are checked for relevance with AI using reference examples and supplementary vocabulary. The reference examples are not the complete official vocabulary list.

## Using the app

- Add an English entry and tap a leaf to review it.
- Answer five quiz questions. Getting at least four right waters the tree once per week and restores 25 health points, up to 100. Health falls by 12 points per elapsed calendar week without watering.
- The learning streak counts consecutive practice days. Progress is saved on the device and can also be saved online.
- Compatible changes from two devices can be combined. Conflicting resets or nickname changes ask you to choose a copy. Offline progress stays on the device until it can be saved.
- Use **Share or restore progress** to copy a private code or load another profile. Anyone with the code can open that profile. Avoid personal details in nicknames and entries.
- The leaderboard is paused for this release. Rankings and score submissions are unavailable. Existing stored scores are left in place.

## Project files

- `public/index.html` contains the browser interface.
- `src/worker.js` contains the Cloudflare Worker. The other files in `src/` contain learning and synchronization helpers.
- `schema.sql` defines a fresh database. The additive migrations in `migrations/` support older databases with the matching starting schema.
- `wrangler.jsonc` contains the existing Worker configuration. The two test configurations are for isolated local testing.
- `tests/` contains the automated checks. See `RELEASE-READINESS.md` before considering a release.

## Local checks

Install Node.js 22.19 or later, then run `npm ci` in the project folder. Run `npm run check` for the automated functional suite and `npm run build` for a local Wrangler build preview. The build uses `--dry-run` and does not deploy.

Run `npm run preview:local` to try an in-memory preview. Its AI is simulated and accepts reviewed entries. Its data disappears when the preview stops. Press Ctrl+C to stop it.

For a local Cloudflare Worker and D1 check, use the dummy database only.

```sh
npx wrangler d1 execute local-test-only --local --config wrangler.local-test.jsonc --file schema.sql --persist-to .local-test-state
npx wrangler dev --local --config wrangler.local-test.jsonc --persist-to .local-test-state --ip 127.0.0.1 --port 8787
```

With that server running, use another terminal for `npm run test:wrangler-local -- http://127.0.0.1:8787`. This writes fictional data to the local database. The configuration has no AI binding. Stop the server with Ctrl+C.

### Optional live AI check

This sends two fictional examples to Cloudflare Workers AI and may incur usage charges. It requires an authorized Cloudflare account. It uses a local Worker with no database binding and does not deploy the app.

After signing in with `npx wrangler login`, start `npx wrangler dev --config wrangler.live-ai-test.jsonc --ip 127.0.0.1 --port 49368`. In another terminal run `npm run test:ai-live -- http://127.0.0.1:49368`. Stop the server with Ctrl+C.
