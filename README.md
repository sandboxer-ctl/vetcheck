# fetchvet

An iPhone-first veterinary urgent-care and emergency workflow application prototype.

## Product areas

- **fetchvet** — client-facing intake completed from the client’s own phone or tablet.
- **admitpet** — staff-facing clinical workflow for patient location, care team, and future treatment orders.
- **whiteboard** — staff-facing list of submitted check-ins. Selecting a patient opens their intake details.

## Shared check-in architecture

Client submissions are sent to a Cloudflare Pages Function and stored in Cloudflare D1. The whiteboard reads the same database, so a client device and a staff device can see the same submitted check-in.

- `migrations/0001_initial.sql` creates the check-in, append-only event, and short-window rate-limit tables; `0002` adds the remaining pet/family details; `0003` adds safe retry idempotency.
- `functions/api/checkins.js` validates and stores public client submissions. `functions/api/whiteboard/checkins.js` returns only limited whiteboard fields, and `functions/api/whiteboard/checkins/[id].js` returns the selected intake details.
- `functions/api/checkins/[id].js` returns full intake details to authenticated staff.
- `functions/_middleware.js` validates Cloudflare Access JWT assertions before any staff GET request.
- The preview workflow creates or reuses a US-jurisdiction D1 database named `fetchvet-shared-preview`, applies migrations, binds it as `FETCHVET_DB`, configures a rate-limit salt, and deploys the Pages Functions.

The public intake endpoint accepts new submissions but never returns patient records. It checks same-origin requests, validates bounded fields, uses a honeypot, and applies a per-IP rate limit. Staff list and detail reads fail closed unless Cloudflare Access is configured and a valid Access JWT is supplied. The whiteboard intentionally shows only pet name, type, check-in time, and status until a staff member opens a record.

## Required Cloudflare setup

The GitHub Actions Cloudflare API token must include:
- **D1 Write** (to create the preview database).
- **D1 Metadata Read** (to look up the preview database).
- **Cloudflare Pages Edit** (to deploy the preview and set its secret).

The Pages project must have a Cloudflare Access application protecting only the staff API path `/api/whiteboard/checkins*`. The public client submission route is `/api/checkins` and must remain outside that Access application. Configure its policy to allow only authorized clinic staff. Then add these variables to the **Preview** environment for the `fetchvet-preview` Pages project:

- `CF_ACCESS_TEAM_DOMAIN` — the team domain, such as `your-team.cloudflareaccess.com`.
- `CF_ACCESS_AUD` — the Access application audience tag.

The preview workflow sets `INTAKE_RATE_LIMIT_SALT` as an encrypted Pages secret. The D1 binding is generated for the preview deployment. Production must use a separate D1 database, a separate Access application/policy, its own binding and secrets, and a reviewed deployment workflow; preview data must not be used as production clinical data.

## Local development

```sh
npm install
npm start
```

The Express server listens on `PORT` (default `3000`). It deliberately returns HTTP 503 for `/api/*` because the local static server has no D1 binding; it must never pretend a check-in was saved.

## Validation

```sh
npm test
npm run test:e2e
```

The source validator checks JavaScript syntax, CSS structure, duplicate IDs, missing DOM references, local assets, accessible field names, required patient-information flows, and the new shared-intake components. Playwright runs browser-level smoke and workflow tests in Chromium and WebKit, including a mobile WebKit profile. WebKit testing is useful Safari-engine coverage, but it is not a substitute for testing on physical iOS Safari.

## Clinical-use boundary

This is not yet approved for real clinical records or production use. Before clinical use, complete and verify staff Access configuration, role-based authorization, production data separation, retention and deletion policy, backup and recovery tests, monitoring, incident response, and a privacy/security review. Confirm clinical consent language and audit requirements with the clinic. Do not treat a successful preview deployment as clinical validation or regulatory compliance.

The interface does not replace clinical judgment or verification by the responsible veterinary professional.
