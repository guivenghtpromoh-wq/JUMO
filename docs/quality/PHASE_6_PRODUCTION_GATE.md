# Phase 6 — production quality gate

This phase validates the storefront before any production release.

## Automated checks

GitHub Actions runs on pushes to `main` and `phase-6-quality`, and on pull requests targeting `main`.

1. Install project dependencies with the npm manifest.
2. Run the automated test script when the project defines one.
3. Run `npm run build`, which includes TypeScript validation through `npm run lint`.
4. Run `npm audit --omit=dev --audit-level=high` against production dependencies.

## Release safety

- Do not modify live product records or inventory as part of quality checks.
- Do not place credentials or environment values in the repository.
- Do not merge a failing quality run.
- Keep Cloudflare Pages production on `main`; previews are for the phase branch.
- Verify the public catalogue and the separate admin/media workflow after a production release.

## Reproducibility note

The repository currently has no committed `package-lock.json`. Until a lockfile is generated and reviewed, CI installs from the declared semver ranges and therefore does not guarantee byte-for-byte dependency resolution across dates.
