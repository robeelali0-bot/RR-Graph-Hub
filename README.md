# RR Graph Hub — free-tier starter

A responsive public website plus a Supabase-backed admin dashboard.

## Included
- Responsive homepage, services, portfolio area, contact details and dark/light theme.
- Customer order form. When Supabase is configured, it saves the order first, then opens WhatsApp with a prefilled message.
- Admin email/password login, order list/status updates, portfolio upload/delete.
- SQL schema with Row Level Security policies.

## Free setup (no paid subscription required to start)

1. Create a free Supabase project at https://supabase.com/.
2. In Supabase, open **SQL Editor**, paste and run `sql/schema.sql`.
3. In Supabase **Authentication > Users**, manually add your admin user:
   - Email: `robeelali0@gmail.com`
   - Set a strong password yourself.
   - Do not enable public sign-ups. Do not share the admin password.
4. In Supabase **Project Settings > API**, copy the Project URL and anon/public key.
5. Put both values in `config.js`. Never put the `service_role` key in browser files.
6. In Supabase **Authentication > URL Configuration**, add your deployed website URL to Site URL and Redirect URLs.
7. Test by creating one customer order and checking the `orders` table; then log in at `/admin.html`.

## Free hosting
- Create a GitHub repository and upload the project files.
- Import the repository into Cloudflare Pages (free plan), using no build command and the project root as output directory.
- Add the deployed URL to Supabase Auth URL configuration.
- You can also test locally with a simple static server; opening `index.html` directly may restrict some browser features.

## Important security note
The SQL policies allow public order submission but restrict reading and managing records to authenticated users. The portfolio management policies allow any authenticated account, so create only your own admin account and keep sign-ups disabled. For a larger team, replace this with a dedicated admin-role table and stricter policies before adding staff accounts.

## Current scope / honest limitations
- WhatsApp uses a free click-to-chat link; the customer must press Send. It is not the WhatsApp Business API.
- EasyPaisa/JazzCash are not automatically charged or verified. Add account details in the site/admin after you decide what public payment details to display; verify transaction IDs manually.
- Chatbot is not connected in this starter. A free scripted FAQ bot can be added without paid AI API usage.
- Supabase and Cloudflare free plans have usage/storage limits and may change their terms. No paid plan is required for the initial setup, but unlimited use is not promised.
- This is a starter project, not yet deployed. You must create/configure your own free accounts and add the Supabase project credentials.
