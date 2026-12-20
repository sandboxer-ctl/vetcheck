# Cageside

Private, iPhone-optimized veterinary ICU treatment sheet.

## Current features

- Email magic-link authentication with an explicit authorized-email allowlist.
- Patient records with a flag displayed to the left of the patient name.
- Time-column ICU sheet for observations. Measurements are blank until entered.
- Treatment orders with dose/instructions directly beneath the order name.
- Clickable IVF/CRI rate entry; the latest recorded mL/hr rate is shown in light blue.
- Time-stamped nursing notes shown as light-blue pulse cards that open on tap.
- Shift handoff summary and print layout.
- Supabase Row Level Security and owner-scoped patient data.

## Run locally

`npm install && npm start`

The server listens on `PORT` (default 3000) and exposes `/health` for deployment health checks.

## Supabase setup

The browser uses the project's publishable key only. Never place a Supabase service-role or secret key in browser code. Auth access is restricted by `public.authorized_users`; the app checks `is_authorized_cageside_user()` and every patient-data table has owner-scoped RLS.

Add the deployed Railway hostname to Supabase Authentication's allowed redirect URLs and set the site URL to that hostname. Email magic links must be enabled. Add authorized email addresses to `public.authorized_users` through an administrator-controlled channel.

## Deployment

Railway service: `cageside-web`. The repository must be granted to Railway's GitHub App before Railway can deploy this private repository. Configure the service source as `sandboxer-ctl/vetcheck`, branch `main`.

Clinical documentation is a recordkeeping aid, not a substitute for the medical record or clinician verification. Verify all orders, doses, fluid rates, and entries before clinical use.
