# fetchvet

iPhone-first veterinary patient-care interface.

## Read this first

- AI coding agents must read [AGENTS.md](./AGENTS.md) before editing, testing, or deploying.
- The application UI is primarily in `public/index.html`. It contains the screen markup, CSS, and client-side JavaScript.
- `server.js` is a small Express server that serves `public/` and exposes `/health`.
- The current browser application source does **not** initialize a Supabase client and does **not** call a patient-data API. Do not claim that this UI is authenticated, synced, or saving real patient records.
- Supabase resources exist separately, but the agreed sequence is to finish and approve the UI using non-production data first. Only then may the user authorize a separate integration phase.
- Page One is patient admission / Patient Information. The ICU Sheet is a separate workspace. Do not confuse the two or invent URL fragments to navigate between them.

## Local development

Requirements: Node.js 22 or later.

```sh
npm install
npm start
```

The server listens on `PORT` (default `3000`) and exposes `/health`.

## Quality checks

```sh
npm test
npm run audit:ui
npm run test:e2e
```

- `npm test` runs source-integrity and regression checks.
- `npm run audit:ui` reports legacy CSS/document-structure debt without rewriting files.
- `npm run test:e2e` runs Chromium and WebKit browser checks at iPhone viewport widths. It compares the PATIENT NAME accordion edges with VITALS, DIAGNOSTICS, and IMAGING, and checks horizontal overflow.
- GitHub Actions runs these checks on this branch and pull requests.
- A passing build or health check is not visual QA. Do not claim a UI change is correct without browser evidence.

## Current known technical debt

- The main HTML file still contains many inline style blocks and inline scripts.
- Twenty-five style blocks remain after the closing HTML element.
- The stylesheet cascade contains more than 9,000 `!important` declarations.
- The source has been given baseline integrity and browser-layout tests, but it has not yet completed a full CSS/JavaScript modularization or a full typography migration.
- The root CSS now defines shared design tokens. Legacy component styles still contain explicit font sizes and spacing values; uniform typography and spacing are not yet fully migrated.

Do not fix this debt by appending another arbitrary override. Trace the complete selector and DOM path, make a minimal structural correction, and extend the regression tests.

## Product and clinical safety

Use the product name `fetchvet` in user-facing text. This interface supports veterinary patient-care workflows; clinical decisions and entries must remain under qualified staff review. Do not invent diagnoses, treatment plans, doses, or clinical facts.
