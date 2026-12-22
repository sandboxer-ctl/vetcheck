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

- `npm test` runs source-integrity and regression checks, including PostCSS parsing of every inline stylesheet and JavaScript syntax checks.
- `npm run audit:ui` reports legacy CSS/document-structure debt without rewriting files.
- `npm run test:e2e` runs Chromium and WebKit browser checks at iPhone viewport widths. It compares the PATIENT NAME accordion edges with VITALS, DIAGNOSTICS, and IMAGING, checks the shared vertical gap and horizontal overflow, and verifies uniform 14px visible Page One typography while preserving the protected reproductive-status section.
- GitHub Actions runs these checks on this branch and pull requests.
- A passing build or health check is not visual QA. Do not claim a UI change is correct without browser evidence.

## Current known technical debt

- The main HTML file still contains many inline style blocks and inline scripts.
- No content remains after the closing HTML element; the audit now fails if trailing markup, CSS, or JavaScript returns.
- The document still contains 253 inline style blocks, including blocks inside the body. PostCSS parses each block in CI; consolidation is still needed to reduce duplication and cascade complexity.
- The stylesheet cascade contains more than 9,000 `!important` declarations. This remains a major maintenance target.
- Visible application text is normalized to 14px with one shared font family and line height. The approved reproductive-status accordion and intentionally hidden labels are preserved as explicit exceptions.
- The root CSS defines shared typography, spacing, control-height, and inset tokens. Legacy spacing declarations still need gradual consolidation.
- The source has baseline integrity checks, Chromium and WebKit layout tests, and a typography audit. It has not yet completed full CSS/JavaScript modularization or validation of every style element's placement.

Do not fix this debt by appending another arbitrary override. Trace the complete selector and DOM path, make a minimal structural correction, and extend the regression tests.

## Product and clinical safety

Use the product name `fetchvet` in user-facing text. This interface supports veterinary patient-care workflows; clinical decisions and entries must remain under qualified staff review. Do not invent diagnoses, treatment plans, doses, or clinical facts.
