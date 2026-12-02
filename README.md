# Query Studio — GitHub + Vercel

Commercial travel FAQ research for ToursByLocals. The existing single-page interface remains available, including query fanout, 20 selected FAQs, 20 additional candidate questions, coverage, sources, and CSV export. A separate **Bulk CSV** tab processes pages from a spreadsheet and generates question-and-answer pairs.

## Deploy from GitHub to Vercel

1. Create a **private GitHub repository** and upload the contents of this project at its root. `package.json`, `vercel.json`, `api/`, `public/`, and `worker/` must be directly inside the repository, not nested in another folder.
2. In Vercel, choose **Add New → Project**, import that repository, and keep the root directory at the repository root.
3. Framework preset: **Other**. Build command: `npm run build`. Output directory: `public`. Use Node.js **22.x** or later and Fluid compute. `vercel.json` already supplies the build/output settings and a 300-second function duration.
4. Add these Vercel environment variables for Production (and Preview if you use previews):

   | Name | Value |
   | --- | --- |
   | `OPENAI_API_KEY` | Your OpenAI API key with access to gpt-6-luna, gpt-6.2-astra, and web search |
   | `APP_PASSWORD` | A long app-access password you choose and share only with intended users |

5. Deploy. Open the app, choose **Settings**, enter the app-access password, and select **Unlock this session**. Users never paste the OpenAI key into the app.
6. After changing environment variables, redeploy. Do not use `NEXT_PUBLIC_` or `VITE_` prefixes for either secret.

The server refuses paid research on Vercel until `APP_PASSWORD` is configured. A password guards the paid API; it is not a full per-user identity or billing system. Keep the password private and configure appropriate provider spending limits. The API key is read only in server functions, not returned in HTML, config responses, exports, checkpoints, browser storage, or error text.

Official Vercel references: [environment variables](https://vercel.com/docs/environment-variables), [function duration](https://vercel.com/docs/functions/configuring-functions/duration), [Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js).

## Single-page research

The current view is retained. Enter a seed keyword, page scope, optional URL, and context. The server generates a 40-query fanout, uses it for live web research, then evaluates 40 candidates and selects 20 questions. The other 20 appear under More questions. Questions are inferred buyer questions, not observed searches or measured demand. Single-page exports contain question text only. Bulk mode additionally writes answers.

## Bulk CSV

Use **Bulk CSV → Download CSV template**. The required input headers are:

`Page id, URL, Target KW, Target Query, SEO Title, SEO Description`

Add one page per row. `Target KW` is the primary seed, with `Target Query` as the fallback. The query, title, description, URL, existing FAQs, and page type inform research. A URL containing `/tour-guides/` is treated as a guide directory; `/tour-details/` is treated as a specific tour. Metadata values and original row order are retained as strings, including leading zeros in IDs.

The export fills:

- `FAQ 1`, `Answer 1`, through `FAQ 20`, `Answer 20`.
- `FAQ Status`, `FAQ Error`, `FAQ Sources`, and `FAQ Review Notes`.

The supplied template repeated FAQ/Answer columns for 11 and 12. The clean template has each pair once. The importer can also accept that original structure: empty or identical duplicate FAQ/Answer columns merge into one; conflicting values produce an explicit error rather than overwriting data. Other duplicate input headers are rejected.

Existing question-and-answer pairs are retained. Existing questions with blank answers receive answers. Empty question slots receive new questions. An answer with a blank question is flagged for correction. Fully populated rows are skipped. Questions are checked for exact normalized duplicates; semantic deduplication relies on model judgment and editorial review.

Upload up to **100 pages / 8 MB** per batch. Select Start bulk generation explicitly. Pages process sequentially. Each new page uses three research requests plus one answer request; the answer request is separate to stay within Vercel function limits. The page research request has a 285-second server deadline and the answer request a 180-second provider timeout. A very large batch can take substantial time and incur API and hosting charges.

**Keep the browser tab open.** This version uses a browser-orchestrated batch, not a durable background queue. Pause batch aborts the active request and preserves completed rows. Download FAQ CSV at any time to save current output. Download checkpoint saves a JSON file containing page data and completed research, without credentials; upload it later and explicitly continue. Research is reused after an answer-stage failure when available. Failed rows are not automatically retried. Closing the tab before exporting or saving a checkpoint loses in-memory progress.

Rows are marked:

- `complete`: 20 pairs are filled and generated answers have supporting citations according to model assessment.
- `needs_review`: 20 pairs are filled but one or more answers lack sufficient evidence or need editorial verification.
- `error` / `paused`: incomplete; the error column explains the state.
- Existing completed rows are kept and shown as existing in the interface.

Answers use cited research and avoid invented prices, guarantees, policies, credentials, or inclusions. Insufficient evidence is stated candidly and flagged. Source URLs and review notes accompany the output. Neither populated cells nor model-supported status certify accuracy; review before publishing. No search volumes or AI citation guarantees are claimed.

The uploaded file is parsed in the browser. Each page's relevant fields and context are sent through this app's server to OpenAI only after starting the batch. OpenAI calls use `store:false`; provider infrastructure policies still apply. The app has no database, file-upload storage, or shared research history. Checkpoints contain your page data: save them appropriately.

## Local development

Requires Node.js 22+. There are no third-party runtime dependencies.

```sh
cp .env.example .env.local
# Set OPENAI_API_KEY and APP_PASSWORD in .env.local.
npm ci
npm run dev
```

Open http://localhost:4173. Secrets are ignored by Git. Do not commit `.env.local`.

```sh
npm test
npm run build
```

`npm test` checks the research pipeline with simulated provider responses, 20 distinct alternatives, CSV parsing/export and metadata preservation, duplicate columns, existing FAQs, server-only secrets, access control, answer validation, and review flags. These tests do not establish a successful live AI run, answer quality, or an actual Vercel deployment. Browser QA used a separate local fixture server and no paid API credentials.

## Project files

- `worker/index.js`: shared research pipeline and original interface.
- `api/[route].js`: Vercel Node adapter, access control, environment configuration, streaming.
- `public/bulk.js`: batch workflow, pause/retry, CSV/checkpoint downloads.
- `public/csv.js`: strict CSV parser and row-preserving FAQ mapping.
- `public/template.csv`: clean input/output template.
- `scripts/`: local development, build, and tests.

This project contains no Sites identity or deployment credentials. The existing Sites-hosted app is unchanged; this is the separate GitHub/Vercel edition.
