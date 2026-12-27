# Reproducible installs and automated tests

The repository commits `package-lock.json` and uses `npm ci` in CI so every run installs the exact dependency tree.

Run the automated core tests with `npm test`. The suite covers formatting helpers, media URL allowlisting, contact/newsletter validation, and product schema rules across the supported product types.

The bootstrap workflow creates the initial lockfile on the dedicated maintenance branch, then runs the same tests, TypeScript build, and production dependency audit before the changes are proposed for merge.
