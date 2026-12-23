# fetchvet

An iPhone-first veterinary patient-care interface.

## Current app structure

- **Patient Information** — patient identity and signalment.
- **Patient Care Team** — people responsible for the patient's care.
- **Patient Care Plan** — care-plan workspace.

The application is a patient-care organization interface. It does not replace clinical judgment or verification by the responsible veterinary professional.

## Runtime and deployment

- `server.js` runs the Express application server and exposes `/health`.
- `wrangler.jsonc` configures the connected Cloudflare Worker named `fetch` as an assets-only Worker serving `public/`.
- The Cloudflare Pages preview workflow deploys each `fetchvet-*` branch to an isolated preview project.

The Worker serves the static interface. It does not attempt to run the Express server inside the Workers runtime.

## Run locally

```sh
npm install
npm start
```

The Express server listens on `PORT` (default `3000`).

## Validate source

Run `npm test` to check inline JavaScript syntax, CSS structure, duplicate HTML IDs, and document boundaries. The preview workflow also runs `wrangler deploy --dry-run` to validate the Worker configuration and asset bundle without publishing it.

## Project structure

- `public/index.html` — application interface.
- `server.js` — Express static-file server and health endpoint.
- `wrangler.jsonc` — Cloudflare Worker and static-assets configuration.
- `package.json` — Node.js project metadata and dependencies.

Before clinical use, verify patient information and care-plan details with the responsible veterinary professional.
