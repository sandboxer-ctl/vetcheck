# fetchvet

An iPhone-first veterinary patient-care interface.

## Current app structure

- **Patient Information** — Patient ID.
- **Patient Status** — Patient status and related patient details.
- **Patient Care Team** — Care-team information.
- **Patient Care Plan** — Care-plan workspace.

The application is a patient-care organization interface. It does not replace clinical judgment or verification by the responsible veterinary professional.

## Run locally

```sh
npm install
npm start
```

The Express server listens on `PORT` (default `3000`) and exposes `/health` for deployment health checks.

## Validate source

Run `npm test` to check inline JavaScript syntax, CSS structure, duplicate HTML IDs, and document boundaries.

## Project structure

- `public/index.html` — application interface.
- `server.js` — static-file server and health endpoint.
- `package.json` — Node.js project metadata and dependencies.

## Branches and previews

`main` is the canonical development branch. The GitHub Actions workflow deploys branches named `fetchvet-*` to isolated Cloudflare Pages previews.

Before clinical use, verify patient information and care-plan details with the responsible veterinary professional.
