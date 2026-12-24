# fetchvet

An iPhone-first veterinary urgent-care and emergency workflow prototype.

## Current interface

- **admitpet** — patient information, family contact, CPR status, and check-in.
- **fetchvet** — hospital location and care-team workflow.
- **admin** — clinic-level settings.

The interface is currently a client-side prototype. The login screen is a visual placeholder, not authentication. Form values are not submitted to a clinical database. CPR and communication-consent decisions remain in page memory only; they are not durable clinical records. Do not enter real client or patient information until authentication, authorization, secure persistence, audit logging, backup, and privacy controls are implemented and reviewed.

The interface does not replace clinical judgment or verification by the responsible veterinary professional.

## Runtime and deployment

- `server.js` provides a local Express static-file server and a `/health` endpoint.
- `public/index.html` contains the semantic page structure.
- `public/styles.css` contains presentation rules.
- `public/app.js` contains client-side interactions.
- `public/google-maps-config.js` supplies the browser-side Maps configuration.
- `wrangler.jsonc` is a separate Workers Static Assets configuration.
- `.github/workflows/fetchvet-preview.yml` deploys `fetchvet-*` branches to the isolated Cloudflare Pages preview project.

The preview workflow uses the Pages deployment command. It does not publish the Worker configured in `wrangler.jsonc`.

## Local development

```sh
npm install
npm start
```

The Express server listens on `PORT` (default `3000`).

## Validation

```sh
npm test
npm run test:e2e
```

The source validator checks JavaScript syntax, CSS structure, duplicate IDs, missing DOM references, local assets, accessible field names, and required patient-information flows. Playwright runs browser-level smoke and workflow tests in Chromium and WebKit, including a mobile WebKit profile. WebKit testing is useful Safari-engine coverage, but it is not a substitute for testing on physical iOS Safari.

## Production-readiness boundary

Before clinical use, the application needs a reviewed backend and data model, real identity and role-based access, secure session handling, server-side validation, encryption in transit and at rest, immutable clinical audit trails, backups and recovery tests, monitoring, and a documented privacy/security assessment. Any Maps browser key must be restricted to approved origins and only the required APIs, with quotas and billing alerts.
