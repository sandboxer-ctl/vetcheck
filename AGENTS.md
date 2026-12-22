# fetchvet — AI engineering handoff

> Read this file before inspecting, editing, testing, or deploying this repository.
> This handoff applies to the current branch `fetchvet-ui-quality-foundation`. The application source baseline is commit `508790965e6576128b845b9f05eba044bd89aadf`; subsequent commits on this branch add documentation and quality checks. Always re-fetch the branch head before editing.

## 1. Mission and product boundaries

- Product name in user-facing text: `fetchvet` (exact lowercase).
- This is an iPhone-first veterinary patient-care interface.
- Work in the existing GitHub repository and existing Railway project. Do not migrate platforms or create parallel implementations.
- The current agreed build sequence is: (1) stabilize and finish Page One / patient admission using mock data, (2) finish the remaining screens and interactions using mock data, (3) only after UI approval connect real patient records to Supabase, then (4) verify authentication, permissions, persistence, and cross-device sync.
- Until the user explicitly changes that sequence: do not add Supabase client code, change Supabase schema/policies, write real patient data, or implement backend integration.
- Never deploy production, merge branches, spend money, or modify production data without explicit user approval.
- Use the existing preview when possible. If a new Railway sandbox is needed and all slots are occupied, the user has authorized deleting the oldest sandbox only. Never delete a different sandbox without explicit approval.

## 2. Repository map (verified)

This repository is unusually small and the UI is concentrated in one large file.

| Path | Purpose |
|---|---|
| `public/index.html` | Entire browser UI, markup, CSS, and client-side JavaScript. Main implementation file. |
| `server.js` | Minimal Express static-file server and `/health` endpoint. |
| `package.json` | Node package metadata; Express 4.21.2 is the runtime dependency; Playwright Test 1.66.1 and PostCSS 8.5.35 are development dependencies. |
| `README.md` | Current project overview, local run instructions, quality checks, and known technical debt. |
| `AGENTS.md` | This file: repository-specific instructions for AI coding agents. |
| `scripts/audit-ui.js` | Source-structure audit; reports known legacy issues without changing files. |
| `test/ui-invariants.test.js` | Node built-in regression checks for source invariants and inline JavaScript syntax. |
| `test/ui-layout.spec.js` | Playwright browser checks for iPhone accordion geometry, fixed spacing, and horizontal overflow. |
| `test/ui-typography-audit.spec.js` | Verifies uniform 14px visible Page One typography while excluding the protected reproductive-status accordion. |
| `playwright.config.js` | Browser-test server and runner configuration. |
| `.gitignore` | Excludes local dependencies and generated browser-test artifacts. |
| `.github/workflows/quality.yml` | Runs source, browser, and audit checks on pushes to this branch and pull requests. |

### Runtime facts verified from source

- `server.js` serves `public/`, returns JSON from `/health`, and falls back to `public/index.html`.
- `package.json` defines `npm start` as `node server.js`, `npm test` as `node --test test/ui-invariants.test.js`, `npm run audit:ui` as `node scripts/audit-ui.js`, and `npm run test:e2e` as `playwright test`.
- The inspected `public/index.html` contains 11,078 lines and 766,863 characters of source.
- The inspected file contains 253 `<style>` tags, 30 `<script>` tags, 76 actual HTML element IDs, 1 inline event-handler attribute, 8 inline style attributes, 98 buttons, 128 inputs, 38 selects, 4 textareas, and 1 form.
- The inspected HTML has no Supabase client initialization and no `fetch()` call. Do not infer that database persistence exists because Supabase resources exist outside this repository.
- There are 9,158 occurrences of `!important` in the inspected HTML. This is a serious cascade-maintenance risk, not a reason to append another override.
- No content remains after the closing `</html>` tag. The audit and regression suite now fail if trailing content returns. The 253 style blocks remain distributed through the document and still need careful consolidation.
- No duplicate HTML IDs were detected. The new test suite checks this on every run using parsed tag boundaries rather than matching arbitrary `id=` text in scripts and data attributes.
- The Patient Care Plan OTHER markup, selectors, accordion scripts, and DVM To Do list references were removed from this snapshot. The regression suite now prevents those specific legacy identifiers from returning.

- The care-plan width defect was traced to later `width:100%` and zero-margin overrides that bypassed the existing 22px right inset used by PATIENT NAME. The current fix uses the shared `--fv-nested-right-inset` token for VITALS and DIAGNOSTICS and removes inner horizontal padding around diagnostic-group accordions so IMAGING aligns within 1px.
- The final typography rule uses high selector specificity to override legacy `!important` declarations. Its inert `:not(#fv-text-size-never-1):not(#fv-text-size-never-2)` specificity boosters are intentional; no elements with those IDs exist. Do not remove them until the legacy font rules have been consolidated.
- GitHub Actions passed all 8 source-integrity tests, 12 Chromium/WebKit browser tests, and the source audit on commit `0fd44bda7914342cdc6b44e40b1d79c6a71d150c`. The audit found no duplicate IDs, no stale OTHER code, and no Supabase client integration. The browser suite does not replace manual iPhone visual review.

## 3. Current architecture and navigation model

- The UI is a single-page HTML application with multiple screen/workspace sections and client-side scripts.
- Page One means patient admission / Patient Information. It is reached from the home/census screen through the new-patient entry point.
- The ICU Sheet is a separate workspace. Do not confuse it with Page One or invent URL fragments to reach screens.
- The patient setup interface uses native `details/summary` accordions and JavaScript transformations that wrap existing cards and sections into collapsible structures.
- Several scripts mutate the DOM after initial markup is parsed. When changing a component, trace: original markup → every script that selects/moves/wraps it → every CSS rule that targets both its original and transformed forms → actual interaction behavior.
- The treatment/care-plan area contains nested accordions for vitals, diagnostics, imaging, and treatment groups. The visual width of a nested item is determined by its entire ancestor chain, not by the child alone.

## 4. Non-negotiable product and design rules

### Product and copy

- Always write the product name as `fetchvet`, lowercase.
- New or edited user-facing UI text is lowercase by default. Preserve proper names and standard professional abbreviations/titles such as Doctor, Assistant, DVM, LVT, and RL.
- Avoid adding explanatory subtitles or helper copy unless requested.
- Use direct, clinically clear wording. Do not invent medical advice, diagnoses, doses, or clinical workflows.

### Patient information protected area

- Preserve the PATIENT INFORMATION reproductive-status accordion exactly as approved after commit `83c1b87a17e14616cf2b2820fd8c3b872d0bc648`.
- Do not change its layout, width, margins, styling, structure, or behavior unless the user explicitly directs and approves that exact change.
- When changing adjacent cards, prove the protected accordion's computed geometry and behavior are unchanged.

### Uniform interface system

Treat these as design invariants, not suggestions:

- Use one shared font family and one shared type-size token across the interface. The user requires equal text sizing; establish hierarchy with weight and color, not arbitrary font-size changes.
- The root CSS tokens now define `--fv-font-family`, `--fv-text-size: 14px`, `--fv-line-height: 1.4`, `--fv-page-gutter: 20px`, `--fv-page-gutter-mobile: 14px`, `--fv-section-gap: 10px`, `--fv-card-padding: 14px`, `--fv-nested-right-inset: 22px`, `--fv-control-height: 44px`, and `--fv-card-radius: 12px`. The body base font uses the family, size, and line-height tokens.
- The global typography rule now normalizes visible application text to 14px with the shared font family and line height. The approved reproductive-status accordion and intentionally hidden labels are excluded to preserve their approved state. The Playwright audit verified 71 visible admission text elements at 14px in both Chromium and WebKit. Legacy component font declarations remain in source but are overridden by the final shared rule.
- Do not introduce tiny helper text. Keep controls and labels readable on iPhone.
- Use the shared spacing tokens above. Do not introduce one-off margins, widths, or padding values without a measured reason.
- Apply `box-sizing: border-box` consistently.
- Every card and accordion header must fit inside its parent content box. Child width must never exceed the parent content width. No negative-margin or `calc(100% + Npx)` width compensation.
- PATIENT NAME is the geometry reference for the VITALS, DIAGNOSTICS, and IMAGING boxes. Their left and right edges must match PATIENT NAME within 1 CSS pixel at 320, 375, 390, 402, and 430 CSS-pixel viewport widths.
- Use a shared container and reusable card/accordion classes. Do not give VITALS, DIAGNOSTICS, IMAGING, PATIENT NAME, or PATIENT CARE TEAM one-off width arithmetic.
- Prefer normal document flow and CSS Grid for two-dimensional layouts; use Flexbox for one-dimensional alignment. Always include `min-width: 0` on shrinkable grid/flex children where content can overflow.
- Keep touch targets usable on iPhone; do not reduce hit areas to make a layout fit.
- Preserve the plus/minus stepper buttons for applicable numeric-entry controls.
- Preserve existing toggle patterns. Do not replace a shared toggle with a visually unrelated control.
- Do not change unrelated sections while fixing one component.

### Layout contract

For every card/accordion, reason from the outer page container inward:

1. page gutter;
2. form/card outer border and padding;
3. accordion body padding;
4. nested card border and padding;
5. control width.

Use a single width rule at each layer: `width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box;`. Do not add width to compensate for padding. A nested box's outer edge must be aligned to the same parent content boundary as its peer; nested content stays inside its own parent's padding.

## 5. Critical source audit findings — do not repeat previous failure mode

The inspected snapshot contains evidence that the current CSS/DOM state is not yet a clean source of truth:

- The file has hundreds of separate style blocks and thousands of `!important` declarations.
- Several style blocks are appended after `</html>`.
- There are repeated and legacy style blocks whose selectors overlap.
- The care-plan width override is not the only rule controlling care-plan geometry. Later blocks also set the care-plan body to `display:flex`, add gaps/padding, and alter children. A fix that only edits one width selector is not a complete cascade audit.
- The inspected snapshot still contains legacy OTHER-related code: JavaScript looks up and moves `.treatment-other-section`, and an old `fetchvet-other-accordion-mark-sync` script remains. A style block also explicitly makes OTHER visible, while another hides it. This is contradictory state. Do not claim OTHER was fully removed unless the markup, every DOM mutation, every listener, and all related CSS are gone or intentionally retained with a documented reason.
- The inspected snapshot's README describes Supabase authentication and owner-scoped patient data, but the current browser source has no Supabase client reference or data fetch. Treat README claims as unverified/stale until implementation and tests prove them.

These findings are why another late CSS patch is not an acceptable long-term fix. Do not append another `!important` override to chase the visual symptom.

## 6. Current quality gates

- Run `npm test` to check core admission markup, unique IDs, the reproductive-status choices, the removed OTHER UI, and syntax of every inline CSS and JavaScript block.
- Run `npm run audit:ui` to report style/script placement, CSS block count, `!important` volume, and stale OTHER references. The audit reports known CSS debt but fails if any content appears after the closing HTML element.
- Run `npm run test:e2e` to launch the app in Chromium and WebKit and compare Patient Name, VITALS, DIAGNOSTICS, and IMAGING box edges at 320, 375, 390, 402, and 430 CSS pixels; it checks the VITALS-to-DIAGNOSTICS gap against the shared token, visible Page One text-size uniformity (excluding the protected reproductive-status section and hidden labels), and horizontal overflow.
- GitHub Actions runs source tests, responsive browser tests, and the audit on pushes to this branch and pull requests.
- Passing source checks do not prove clinical workflow correctness, accessibility, or visual behavior outside the tested viewports. Browser evidence is required before claiming a UI fix works.

## 7. Required workflow for every code change

1. **Confirm source of truth.** Fetch the current branch head, working tree status, and target file blob before editing. Do not assume an earlier conversation's commit is still current.
2. **Reproduce.** Identify the exact screen, viewport, parent/child DOM structure, computed width, padding, margin, box-sizing, and overflow causing the issue. Capture before-state evidence.
3. **Trace dependencies.** Search all selectors, scripts, event handlers, IDs, class names, and DOM transformations touching the component.
4. **Write a narrow specification.** State expected geometry and behavior, what must not change, and how success will be measured.
5. **Make the smallest complete fix.** Prefer editing/removing the conflicting source rule over adding another override. Do not reformat or redesign unrelated code.
6. **Test behavior.** Exercise every affected control, open/close states, empty and populated states, validation, and keyboard/screen-reader semantics where applicable.
7. **Test responsive geometry.** At minimum test iPhone widths 320, 375, 390, 402, and 430 CSS px, plus a desktop width. Check horizontal overflow and compare aligned card edges using measured bounding boxes, not visual intuition.
8. **Run deterministic checks.** Check HTML parsing/validity, duplicate IDs, JavaScript syntax, console errors, missing assets, and the actual `/health` endpoint. Add automated tests as the code is modularized.
9. **Run regression checks.** Verify the protected reproductive-status accordion, Page One navigation, Patient Information, Patient Care Team, Patient Care Plan, vitals, diagnostics, imaging, and ICU Sheet remain functional.
10. **Inspect the actual preview.** A successful build or HTTP 200 is not visual QA. Open the exact preview on a real browser viewport and inspect screenshots/computed geometry. Never say alignment is fixed without this evidence.
11. **Commit and report precisely.** State exact branch, commit, changed files, checks run, checks not run, preview URL, and whether production was untouched. Do not deploy unless explicitly requested.

## 8. AI agent operating rules

- Read this file and the relevant source before acting. Do not rely on summaries alone.
- Never invent a framework, dependency, API, route, database integration, or screen URL.
- Do not perform a wholesale rewrite of the 771 KB HTML file as a first step. First map the application and extract stable components incrementally with regression coverage.
- Do not create a second app or parallel copy of the UI.
- Do not use automated formatting on the entire legacy HTML file until the user approves a migration plan and the diff can be reviewed safely.
- Never weaken, delete, skip, or rewrite tests to make a change pass.
- A test written by the same agent is not independent proof. Use fixed expected values, regression fixtures, and visual measurements that are not generated from the implementation under test.
- If the required browser/visual QA capability is unavailable, state that limitation and do not claim visual success.
- If the user's request is ambiguous, ask one focused question. Otherwise act without unnecessary questions.
- Keep explanations concise and evidence-based. No progress filler.

## 9. Safe modernization path (incremental, not a rewrite)

Recommended sequence after the user approves a dedicated cleanup phase:

1. Add a repeatable local test/lint/format setup and CI checks without changing runtime behavior.
2. Add a baseline screenshot suite for Page One and key screens at the required iPhone widths.
3. Move the document back to valid HTML structure; relocate trailing style/script blocks into their correct locations without changing behavior.
4. Consolidate duplicate/overlapping CSS into design tokens and a small set of component styles. Remove obsolete rules only after proving they are unused.
5. Extract client-side JavaScript by feature into separate files/modules while preserving behavior and event contracts.
6. Add tests around DOM transformations and interactive controls.
7. Only after the frontend is approved, implement Supabase integration in a separate, reviewable phase with RLS and role-permission tests.

Do not combine these phases into one giant pull request.

## 10. Verified repository snapshot

- Repository: `sandboxer-ctl/vetcheck`
- Inspected branch: `fetchvet-ui-quality-foundation`
- Inspected application source commit: `508790965e6576128b845b9f05eba044bd89aadf`
- Inspected `public/index.html` blob: `8beefdcdcbc933987aa9e11bca5e38c4dc485680`
- The branch may move. Always re-fetch before editing.


## 10. Research basis and engineering standards

These practices inform this handoff. They are engineering guidance, not claims that this repository already meets the standards.

- **Google Cloud — change safety:** use design → development → qualification → rollout; pair changes with unit/integration tests, presubmit checks, and human review. See https://docs.cloud.google.com/docs/cloud-approach-to-change
- **Google Cloud — AI coding guardrails (December 12, 2026):** do not trust an agent's self-authored checklist or self-reported passing tests as the sole evidence. Use independent expected outcomes, mutation/fault checks, deterministic gates, and constrained review. Their published experiment reported that many runs passing their own tests failed against an independent grading key. See https://cloud.google.com/blog/topics/developers-practitioners/designing-better-loops-how-to-build-reliable-guardrails-for-multi-agent-coding
- **Purdue — software testing:** use requirements-based tests, black-box and white-box coverage, unit/integration/regression testing, code inspection, boundary cases, and explicit negative/error cases. See Purdue CS 408: https://www.cs.purdue.edu/homes/pfonseca/teaching/cs408/24spring/
- **Purdue — AI and software engineering:** Purdue's AI/coding-agent course description emphasizes evaluating reliability, security, effectiveness, and usability rather than treating generated code as inherently correct. See https://cs.purdue.edu/graduate/variable-courses.html
- **MIT — software construction:** good code should be safe from bugs, understandable, and ready to change; use specifications, tests, code review, immutability, abstract data types, and interfaces. See https://openlearninglibrary.mit.edu/courses/course-v1:MITx+6.005.1x+3T2016/about
- **MDN — layout fundamentals:** use box sizing intentionally and understand that flex items grow/shrink within their parent; choose Grid/Flexbox according to layout needs rather than patching overflow with arbitrary width arithmetic. See https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Box_sizing and https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout

### Practical consequence for this repository

A prompt is not a quality-control system. The repository must progressively gain deterministic checks: parser/linter, duplicate-ID check, JavaScript syntax check, unit/integration tests, browser end-to-end tests, accessibility checks, and screenshot/geometry regression tests. Expected dimensions and protected-section invariants must be specified independently of the implementation being tested. Keep agent roles specialized when useful (implementation, independent test/review), but do not assume that adding more agents or asking the same agent to "double-check" guarantees correctness.
