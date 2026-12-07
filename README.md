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

### Destination tour inventory research (v12)
Live generation now discovers the destination's ToursByLocals listing and inspects at least five distinct tour detail pages through web search. The server checks completed `open_page` tool actions against the returned listing and tour URLs; search snippets alone do not pass. Insufficient access stops generation with an explicit error. The Sources tab shows sampled tours, selection evidence and local decision context. Search ordering is never presented as a top-rating ranking; visible recommendation or rating evidence is required for those labels.

For city listings, the approved Paris primary set defines the same 20 buyer needs. Research should localize only a few questions with relevant landmarks or neighborhoods, retaining breadth and simple wording; a coherent destination-specific order is allowed. This is prompt guidance, not a guarantee of semantic quality, and generated sets need editorial review. The fixed Paris demo still bypasses live research and keeps all approved wording/order. Bulk exports still contain primary questions only. The publishing URL remains metadata; inventory pages are discovered independently from the seed. Live integration requires the server API key. Automated tests mock provider responses; actual provider retrieval and output quality have not been verified in this update.

Bulk CSV now loads the included project input automatically when opened. Search and select multiple destinations with checkboxes, generate, then download the complete inventory. File upload/reset/checkpoint tools are under a collapsed recovery section. Selected destinations appear first; the rest are alphabetized. Existing FAQ content, answers and unselected rows remain preserved.
