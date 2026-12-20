# Cageside

Private veterinary ICU workspace. Patient records are stored in Supabase with Row Level Security and owner-scoped access. The app uses email magic-link sign-in and does not expose a sign-up form.

## Run

`npm install && npm start`

Configure Supabase Auth redirect URLs for the deployed host. Create/authorize users from the Supabase dashboard before they can sign in.

Clinical entries are user-entered records; verify all orders, rates, and patient data against the medical record.