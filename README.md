# Living English Tree AI

A mobile-friendly web-app prototype for Grade 9 English Unit 1: School Life. The public website, AI checker, and shared leaderboard are designed to run in Cloudflare. Visitors only need a browser. They do not need an app download, API key, or your computer to be online.

## Included features

- AI relevance check for words, phrases, terms, and sentences.
- Compact feedback: a relevance percentage and an explanation capped at 8 words.
- Accepted entries add leaves and visible branches.
- Tree health drops by 15 points per elapsed calendar week when the user next opens the site.
- One short watering quiz each week; a correct answer restores 25 health points.
- Shared top-10 leaderboard stored in Cloudflare D1.
- Mobile-friendly layout and safe DOM text rendering.
- Server-side Cloudflare Workers AI calls. No AI key is exposed in the browser.

## Resource-saving choices

- Uses Cloudflare's small `@cf/ibm-granite/granite-4.0-h-micro` model rather than the older model ID that was in the previous prototype.
- Sends only the entry text, with a 180-character limit.
- Caps AI generation at 90 tokens and asks for an explanation of no more than 8 words.
- Caches identical AI reviews at the Cloudflare edge for up to 24 hours using a one-way hash of the entry. The cache key does not contain the submitted text. Edge cache availability is best-effort, so uncached requests still work normally.
- Keeps the latest 50 reviews in each browser so repeating a rejected entry does not call the AI again on that device.
- Caches leaderboard reads for 30 seconds and clears the current edge cache after a score is published.
- Uses one small D1 query to load the top 10 leaderboard entries when the leaderboard cache misses.

Cloudflare's available models, quotas, and prices can change. Check the current Workers AI model page and usage dashboard before making the site public. The cache reduces repeat work but cannot prevent all abuse of a public endpoint.

## What is and isn't shared

The leaderboard is shared through D1. Each student's tree entries, health, quiz status, and recent review cache are stored in that student's own browser. Switching devices or clearing browser data does not transfer that tree. This is a prototype, not an authenticated student-account system.

The anonymous leaderboard is not cheat-proof: a visitor can submit a made-up score or use another person's nickname. Do not use it for official competition results until authentication and server-verified scoring are added. Use nicknames only, never real names, emails, school IDs, or other personal information.

## Tests

Run `npm run check` with Node.js installed. The checks cover Worker syntax, simulated AI accept/reject responses, short-review limits, request validation, edge-cache reuse, leaderboard operations, page-script syntax, tree growth, quiz watering, and weekly decay.

**These are local automated tests with simulated AI and database bindings. They do not prove the live Cloudflare model, D1 database, or public deployment works.** Those must be checked after deployment.

## Deploy to Cloudflare (first time, with a parent or teacher)

1. Create a GitHub repository and upload the *contents* of this folder, preserving `public/`, `src/`, `tests/`, `schema.sql`, `wrangler.jsonc`, and `package.json`. Do not upload passwords, API keys, or account tokens.
2. In Cloudflare, create a D1 database named `living-english-tree-leaderboard` and copy its database ID.
3. In `wrangler.jsonc`, replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` with the actual database ID. It identifies the database and is not a password.
4. Open the new D1 database's SQL console and run the complete contents of `schema.sql`.
5. In Workers & Pages, connect the GitHub repository or use Cloudflare's current Git deployment flow. Use `npm install` for dependencies and `npx wrangler deploy` as the deploy command, with the repository root as the project root.
6. Confirm the Worker uses the `AI`, `DB`, and `ASSETS` bindings from `wrangler.jsonc`. The configured AI model is `@cf/ibm-granite/granite-4.0-h-micro`.
7. Open the public `*.workers.dev` URL. Then open `<your-url>/api/health`; all four fields should be `true`.
8. Test a relevant entry such as `Our science class starts at nine.` and an unrelated entry. Then publish a nickname score and check the same leaderboard from a second device/browser.
9. Only share the URL after those real-world checks pass.

A successful `/api/health` response only confirms that bindings exist. It does not prove that AI inference or every feature works. If a billing or plan-upgrade screen appears, pause and ask a parent/guardian before continuing.
