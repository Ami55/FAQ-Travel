# Query Studio — GitHub + Vercel

Commercial travel FAQ research for ToursByLocals. The app now opens the approved Paris set: 20 primary FAQs and 20 additional review questions. Single-page and bulk exports include only the primary 20. Bulk does not generate answers.

## Deploy from GitHub to Vercel

1. Create a **private GitHub repository** and upload the contents of this project at its root. `package.json`, `vercel.json`, `api/`, `public/`, and `worker/` must be directly inside the repository, not nested in another folder.
2. In Vercel, choose **Add New → Project**, import that repository, and keep the root directory at the repository root.
3. Framework preset: **Other**. Build command: `npm run build`. Output directory: `public`. Use Node.js **22.x** or later and Fluid compute. `vercel.json` already supplies the build/output settings and a 300-second function duration.
4. Add these Vercel environment variables for Production (and Preview if you use previews):

   | Name | Value |
   | --- | --- |
   | `OPENAI_API_KEY` | Your OpenAI API key with access to gpt-6-luna, gpt-6.2-astra, and web search |

5. Deploy and open the app. No app access password is required. Users never paste the OpenAI key into the app.
6. After changing environment variables, redeploy. Do not use `NEXT_PUBLIC_` or `VITE_` prefixes for the API key.

The app has no access-password gate. The API key is read only in server functions, not returned in HTML, config responses, exports, checkpoints, browser storage, or error text.

Official Vercel references: [environment variables](https://vercel.com/docs/environment-variables), [function duration](https://vercel.com/docs/functions/configuring-functions/duration), [Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js).

## Approved Paris workflow

The app opens with the exact user-approved Paris set: 20 primary questions and 20 additional questions. `public/approved-paris.js` is the authoritative copy. Both lists preserve wording, punctuation and order; no rewriting, deduplication, scoring or replacement is applied. This set addresses travelers already on the city listing page, choosing a tour and guide. It includes the approved art/history/food, day-trip, cruise and experience-timing questions in Additional, with their intentional overlaps retained.

Use **Load approved Paris FAQs** to restore it. Broad Paris private-tour seeds also load this set without an OpenAI call. Other city seeds still use the older live workflow and require the server API key; they are not approved templates and are not made by swapping city names in the Paris copy. No model star ratings are invented for the approved list.

**Export 20 primary FAQs** always exports the primary list, even while viewing Additional. Additional is for review/copying in the app, not the current file output. The approved set does not perform fresh web research, verify schedules or supplier terms, or supply answers.

## Bulk CSV — questions only

The required input headers remain `Page id, URL, Target KW, Target Query, SEO Title, SEO Description`. Optional `productType` and `place` columns are preserved. If targeting fields are blank, a Tour row with a place value can derive a seed from that explicitly supplied place, without reading the URL. Approved Paris rows receive the exact primary 20. Only `FAQ 1` through `FAQ 20` are filled. No additional questions or new answers are written. Existing FAQ and Answer cells, metadata and input order are preserved. To replace an older question set, clear its FAQ cells in a copy before importing; populated questions are not silently overwritten.

The app adds workflow status fields and marks filled rows `questions_ready`. Rows with all 20 questions already present are kept. CSV quoting, duplicate-header checks, pause/retry and checkpoint downloads remain supported. Use up to 100 rows / 8 MB per batch and keep the browser tab open; there is no background queue. Other destinations may incur API charges. The answer endpoint remains in the codebase for future work, but this questions-only batch does not call it.

The single-page publishing URL and bulk page ID, URL and SEO metadata remain bookkeeping only. No publishing-page audit is performed. Source metadata is not treated as an instruction. No observed demand or AI citation performance is claimed.

## Local development

Requires Node.js 22+. There are no third-party runtime dependencies.

```sh
cp .env.example .env.local
# Set OPENAI_API_KEY in .env.local.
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
- `public/approved-paris.js`: authoritative approved primary and additional wording.
- `public/bulk.js`: questions-only batch workflow, pause/retry, CSV/checkpoint downloads.
- `public/csv.js`: strict CSV parser and row-preserving FAQ mapping.
- `public/template.csv`: clean input/output template.
- `scripts/`: local development, build, and tests.

This project contains no Sites identity or deployment credentials. The existing Sites-hosted app is unchanged; this is the separate GitHub/Vercel edition.


## Paris demo and CSV walkthrough
The Paris demo card opens the approved questions, loads a blank demo row into Bulk CSV, and offers downloadable before/after CSV files. The filled example contains only primary FAQ 1–20, with Answer cells and metadata unchanged. The demo row uses the clearly labeled ID demo-paris-001. Run npm run build before serving to create the static CSV examples.

## Fixed project input
Load project input in Bulk CSV loads the exact supplied `(1).csv` as public/project-input.csv. It preserves all 1,843 source rows in exports and defaults to Paris. A destination selector exposes Tour rows with a nonblank place; these include regions as well as cities and require review. Only the selected destination is processed after Start; all other source cells remain unchanged. No API calls are made on load. The input is bundled as a downloadable asset with this app.

### Tour listing overview (v13)
Live research now aims to review the first five paginated tour result pages, using titles and short card descriptions. Opening individual tour details is not required. Retrieved listing URLs/citations support the reported page coverage; unavailable pages are disclosed and do not block generation. With no supported listing content, local tour examples are omitted and general buyer questions remain. The Sources tab reports actual listing-page coverage. Paris remains the unchanged approved pilot. Tests mock provider responses; live pagination retrieval has not been verified in this update.

Bulk CSV now loads the included project input automatically when opened. Search and select multiple destinations with checkboxes, generate, then download the complete inventory. File upload/reset/checkpoint tools are under a collapsed recovery section. Selected destinations appear first; the rest are alphabetized. Existing FAQ content, answers and unselected rows remain preserved.

### Bulk Additional questions
Successful bulk research now retains the 20 Additional questions separately from FAQ 1–20. They can be expanded per city and downloaded as additional-faqs.csv (one row per ready city). Existing primary exports remain unchanged. Additional sets are cached in browser storage keyed by page ID and the exact primary set, and included in saved checkpoints; download a checkpoint for portable recovery. Browser cache is origin-specific and can be cleared by the browser.

Upload a previously completed CSV under Other files & recovery to generate missing Additional sets for its completed rows. Full inventory imports select completed rows and preserve other rows. Additional generation sends existing FAQ 1–20 as lockedPrimary and skips primary drafting; it never writes into the primary sheet. Previously discarded alternatives cannot be recovered: these runs create new alternatives. Non-Paris live generation requires a configured server API key; tests use mocked provider responses.

### Automatic progress recovery
Bulk sheet contents, primary questions, Additional sets, row statuses, selections and completed research responses are saved to browser localStorage after state changes and on pagehide. Opening Bulk restores saved work without starting requests. Completed rows/Additional sets are skipped; interrupted running rows are restored for explicit continuation. Reload included input merges saved completed rows by Page id instead of discarding them. Autosave failure is visible; Save progress JSON remains the portable backup. Storage is per browser/origin: localhost and Vercel do not share it, and browser storage deletion removes automatic recovery. In-flight provider requests cannot be resumed across reloads; completed results are preserved. No credentials are included in snapshots.
