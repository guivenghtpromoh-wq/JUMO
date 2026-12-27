# JUMO — Production audit (2026-12-27)

**Status: production deployed; residual checks documented. No claim of security certification.**

## Production state verified

- GitHub repository: `guivenghtpromoh-wq/JUMO`, visibility **private**, default branch `main`.
- Cloudflare Pages project: `jumo-vitrine`, production branch `main`.
- Latest production deployment: `0d3eeae5-f29b-45a6-988a-dbc368df492e`; deployment stage `deploy` completed with status `success`.
- Public site: https://jumo-vitrine.pages.dev
- Admin route: https://jumo-vitrine.pages.dev/admin
- Worker API: https://jumo-api.schoolhaiti07.workers.dev
- Supabase project: `slvwmgsoyrzdijcvwvhw`; project health `ACTIVE_HEALTHY`.
- Supabase Edge Functions: `jumo-media` ACTIVE (version 5, JWT verification enabled) and `jumo-admin-bootstrap` ACTIVE (version 1; JWT verification disabled intentionally because it validates a one-time bootstrap token in its own code).
- GitHub Actions Quality run for production commit `97d8c34eb04e89ff1cf3ba725a4cb5c743837913`: completed successfully. Its steps passed exact dependency installation, automated tests, TypeScript/production build, and production dependency audit.
- The workflow uses read-only repository permissions (`contents: read`).

## Security controls already in place

- RLS enabled on ordinary exposed public tables; public catalogue reads are policy-limited.
- Administrative writes require the admin policy and AAL2.
- Media upload/delete is handled by the `jumo-media` Edge Function with authentication, role, AAL2, origin, MIME/signature, size, and path checks.
- Bootstrap token is one-time and expiry-checked; direct client access to its private table is not granted.
- Legacy product-level stock adjustment RPC has been retired; controlled variant stock adjustment is used.
- Anonymous database writes to the contact table are disabled; the public contact flow uses WhatsApp.
- User-confirmed Android functional checks and image upload/deletion checks were completed in the prior test pass. This report does not independently reproduce those actions in a live Android browser session.

## Items deliberately not changed

1. **Supabase leaked-password protection** remains disabled. Supabase Security Advisor reports `auth_leaked_password_protection` as a warning. Enabling it requires an eligible paid Supabase plan; the user requested that this plan-gated item be left unchanged.
2. **GitHub branch protection/rulesets** could not be verified or configured through the connected GitHub integration. The private-repository ruleset endpoint returned HTTP 403 with GitHub's message that an upgrade to GitHub Pro or making the repository public is required. The repository remains private; no plan upgrade or visibility change was made.
3. **GitHub native secret-scanning alerts and a complete historical secret scan** were not accessible through the current integration. A previous Gitleaks scan passed for its recorded run, but this is not proof that every historical object and alert is clear.
4. **Live browser/Android end-to-end checks** were not executable from the connected repository and cloud-account tools. The user's earlier confirmation of Android testing is retained as user-reported validation, not represented as a fresh automated test.

## Current Supabase Advisor finding

- One warning: `auth_leaked_password_protection` — left unchanged as explicitly requested.
- The earlier informational unused-index findings are not treated as production blockers.
- The private bootstrap-token table intentionally has no client-facing RLS policy.

## Completion statement

The production deployment and automated CI quality gate are verified successful, and the repository is private. The plan-gated Supabase password protection remains intentionally disabled. GitHub branch protection is also unavailable for this private repository under the currently accessible GitHub plan/integration. Native secret-scanning status and a fresh real-device browser pass remain unverified. Do not describe this as a zero-vulnerability result or a security certification.
