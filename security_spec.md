# JUMO — Security Specification

## 1. Application architecture
- Supabase is the sole provider for application identity, PostgreSQL data and product media.
- Cloudflare Pages serves the public storefront and administration frontend.
- Cloudflare Worker `jumo-api` proxies media requests to the Supabase Edge Function.
- No Firebase or Firestore service is used by the active `refonte-site-vitrine` application.
- The public frontend contains only the Supabase publishable key. Secret and service-role keys must remain in server-side Supabase secrets and must never be committed.

## 2. Administrator authentication
- The initial administrator account is created only through a single-use, expiring bootstrap activation token.
- The administrator signs in through Supabase Auth and must complete TOTP multi-factor authentication.
- Sensitive administration operations require an authenticated, confirmed account with JWT assurance level `aal2`.
- Authorization uses trusted `app_metadata` and the configured administrator identity; user-editable profile metadata must never grant administrator access.
- Bootstrap tokens, passwords, TOTP secrets and recovery codes must never be stored in source control, logs or public documentation.

## 3. Database access
- Row Level Security is enabled on every exposed application table.
- Public visitors may read only active public catalogue data and public store settings.
- Public visitors may create contact messages only through the explicitly permitted insert policy; they cannot read or manage private messages.
- Only an authorized administrator at `aal2` may modify catalogue, inventory, settings and audit data.
- Stock updates use a database function that checks administrator authorization, prevents negative stock and records inventory movements atomically.
- No fake or demo catalogue data may be written to production.

## 4. Product media
- The `jumo-product-media` bucket is public-read; public-read access is intentional for published product media.
- Upload and deletion are mediated by the `jumo-media` Edge Function and require administrator authentication at `aal2`.
- The Edge Function accepts browser requests only from `https://jumo-vitrine.pages.dev`.
- The function validates the media MIME type, file signature, file size and product object path before writing or deleting.
- Storage writes use a server-only Supabase secret. No browser-side policy may grant public upload or delete access.
- The Cloudflare Worker applies its own exact-origin allowlist and proxies only the media routes.

## 5. Repository and deployment
- Never commit `.env`, credentials, access tokens, private keys, bootstrap activation links or TOTP material.
- `.env.example` may contain variable names and empty placeholders only.
- Frontend publishable keys and public project identifiers are not substitutes for server secrets; database security must rely on RLS and server-side authorization.
- Production deployment is performed through Cloudflare Pages and Cloudflare Workers. The active work branch is `refonte-site-vitrine`; do not deploy or merge unrelated legacy code from `main` without review.
- Before release, inspect the complete commit history and GitHub secret-scanning alerts, not only the latest file versions.

## 6. Required release checks
- Run dependency installation, TypeScript checks and a production build.
- Verify anonymous visitors cannot modify protected tables or upload/delete media.
- Verify an administrator with `aal2` can perform permitted actions and an administrator at `aal1` is denied.
- Verify upload, public retrieval and deletion for supported image and video formats.
- Verify invalid MIME/signature, oversized files, invalid paths and disallowed origins are rejected.
- Verify stock cannot become negative and successful adjustments are audited.
- Review Supabase security/performance advisors, Cloudflare security settings and GitHub dependency/secret alerts before production release.

## 7. Database privilege hardening
- The `anon` role has only SELECT privileges on public catalogue tables (`products`, `categories`, `brands`, `product_variants`, `product_media`, `store_settings`) and INSERT on `contact_messages`.
- Anonymous INSERT/UPDATE/DELETE/SELECT access to administration, inventory and audit tables is not granted.
- Inventory adjustment RPCs verify administrator authorization at `aal2`, bind the actor UID to the authenticated UID, reject zero or negative resulting stock, validate movement reasons, and record product/variant identifiers from database records.
- The one-time bootstrap token table has RLS enabled, no client policies, and no direct `anon` or `authenticated` privileges. Its token-consumption function is executable only by `service_role`.
