# fetchvet

An iPhone-first veterinary urgent-care and emergency workflow application prototype.

## Product areas

- The first screen presents two choices: **fetchvet** for client intake and **admin** for clinic/staff access. The client intake opens without an account; admin access prompts for the clinic password and contains clinic initiation details.
- The preview-only test shortcut is enabled only for branch preview deployments. Entering the exact clinic name `091811` in the clinic setup field opens an isolated test staff session. The API requires a preview-only environment flag and a branch-preview hostname, and rejects a database whose clinic name is not `091811`. This shortcut is not enabled for production and must never be copied into production configuration.

- **fetchvet** — client-facing intake completed from the client’s own phone or tablet.
- **admitpet** — staff-facing clinical workflow for patient location, care team, and future treatment orders.
- **whiteboard** — staff-facing list of submitted check-ins. Selecting a patient opens their intake details.

## Shared check-in architecture

Client submissions are sent to a Cloudflare Pages Function and stored in Cloudflare D1. The whiteboard reads the same database, so a client device and a staff device can see the same submitted check-in.

- `migrations/0001_initial.sql` creates the check-in and append-only event tables; `0002` adds pet/family details; `0003` adds safe retry idempotency; `0004` creates clinic, administrator, staff-session, and login-rate-limit tables; `0005` adds pet gender and sex-specific fixed status.
- `functions/api/checkins.js` validates and stores public client submissions. `functions/api/whiteboard/checkins.js` returns only limited whiteboard fields, and `functions/api/whiteboard/checkins/[id].js` returns the selected intake details.
- `functions/api/checkins/[id].js` returns full intake details to authenticated staff.
- `functions/_middleware.js` validates the opaque, hashed staff session before any whiteboard GET request. `functions/api/auth/` contains first-admin setup, username/password sign-in, session status, and sign-out routes.
- The preview workflow creates or reuses a US-jurisdiction D1 database named `fetchvet-shared-preview`, applies migrations, binds it as `FETCHVET_DB`, configures a rate-limit salt, and deploys the Pages Functions.

The public intake endpoint accepts new submissions but never returns patient records. It checks same-origin requests, validates bounded fields, uses a honeypot, and applies a per-IP rate limit. CPR consent records are written with a server-controlled consent-version identifier, canonical statement text, server receipt timestamp, and confirmation method; client-supplied statement text and timestamps are not treated as authoritative evidence. Staff list and detail reads fail closed unless a valid clinic staff session is present. The whiteboard intentionally shows only pet name, type, check-in time, and status until a staff member opens a record.

## Required Cloudflare setup

The GitHub Actions Cloudflare API token must include:
- **D1 Write** (to create the preview database).
- **D1 Metadata Read** (to look up the preview database).
- **Cloudflare Pages Edit** (to deploy the preview and set its secret).

Before initial clinic setup, add a high-entropy `FETCHVET_SETUP_CODE` repository Actions secret (at least 24 characters). The deployment workflow installs it as a Cloudflare Pages secret. Clinic initiation stays locked if the secret is missing; the setup API rejects requests without the code and allows the first administrator to be created only once per database. Do not share the setup code in chat, source code, or logs. After setup, the administrator creates the clinic name, clinic email, username, and a password of at least 12 characters. The setup route enforces a single clinic record and a unique initial administrator. Passwords are salted and hashed with PBKDF2-HMAC-SHA-256; only the password hash is stored. Successful sign-in creates a 12-hour Secure, HttpOnly, SameSite=Strict session cookie. Whiteboard list and detail routes require a valid active staff session. The public client submission route remains unauthenticated and never returns patient records.

The preview workflow applies the versioned staff-auth migration. Protect preview deployments with Cloudflare Access before entering real personal or clinical information. Production must use a separate D1 database, unique secrets, a reviewed deployment workflow, staff account lifecycle and role-management UI, backups, retention controls, and a privacy/security review; preview data must not be used as production clinical data.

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
