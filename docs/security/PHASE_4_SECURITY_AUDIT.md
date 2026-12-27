# JUMO — Phase 4 Security Audit

**Status: in progress — not certified complete.**  
**Scope:** production project `JUMO`, Supabase project `slvwmgsoyrzdijcvwvhw`, GitHub branch `refonte-site-vitrine`. This report does not cover the legacy `main` branch or the complete Git object history.

## Verified controls

- All ordinary tables in the exposed `public` schema have Row Level Security enabled (0 tables without RLS at the time of this check).
- Public views checked in `public` use `security_invoker=true` (0 views missing this option).
- No `SECURITY DEFINER` function in `public` was found executable by `PUBLIC`.
- Anonymous users have no write access to `public.contact_messages`. The public Contact page redirects to WhatsApp and does not submit database messages. The unused anonymous INSERT grant and visitor insert policy were removed; any future database inserts are restricted to authenticated admins and status `new`.
- Public catalogue read policies expose published products, related variants/media, active brands/categories, and store settings. Administrative mutations are guarded by the admin policy and AAL2 requirement.
- The legacy product-level stock adjustment RPC is revoked from `anon` and `authenticated`; variant stock adjustment is the controlled path. Recent migration history includes `jumo_retire_legacy_product_stock_rpc` and `jumo_derive_stock_audit_metadata`.
- The private bootstrap-token table has RLS enabled and intentionally has no client-facing policies; direct access is restricted by grants.
- The current Supabase project reports `ACTIVE_HEALTHY`.

## Current findings and blockers

1. **Leaked-password protection is disabled.** Supabase Security Advisor reports `auth_leaked_password_protection` as a warning. Enabling this requires an eligible Supabase plan. No plan upgrade was performed.
2. **GitHub branch protection is not confirmed enabled.** The available GitHub integration did not expose a usable branch-protection write/read operation during this audit.
3. **Secret scanning and complete history review are incomplete.** Searches of the active branch did not find several known credential patterns, but this is not proof that the entire Git history is clean. GitHub secret-scanning alerts could not be retrieved through the available integration.
4. **Browser end-to-end checks remain outstanding.** Admin login with a fresh AAL2 session, Android image upload, image deletion, WhatsApp contact navigation, and unauthorized request rejection have not all been exercised in a real browser session in this audit.
5. **No public database contact form is currently implemented.** The public contact page uses WhatsApp; if a database-backed form is introduced later, it must be added behind server-side rate limiting and bot protection before enabling anonymous writes.
6. **Legacy `main` branch is outside this deployment audit and has not been modified.** Its older Firebase configuration and repository history require a separate review before the repository can be declared clean.

## Recent migration sequence checked

- `20261227062208_jumo_restrict_anonymous_table_privileges`
- `20261227062226_jumo_harden_variant_stock_adjustment`
- `20261227062304_jumo_harden_authenticated_grants_and_variant_stock`
- `20261227062640_jumo_derive_stock_audit_metadata`
- `20261227062935_jumo_retire_legacy_product_stock_rpc`
- `20261227063246_jumo_remove_unneeded_anonymous_contact_insert`

## Completion criteria

Phase 4 must remain open until the external plan/security settings are resolved or explicitly accepted as residual risks, GitHub branch protection and secret-scanning/history review are verified, and the real browser checks are completed. No claim of complete security or zero vulnerabilities is made by this report.
