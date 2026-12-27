# Reproducible installs and automated tests

The repository commits `package-lock.json` and uses `npm ci` in CI so every run installs the exact dependency tree.

Run the automated core tests with `npm test`. The suite covers formatting helpers, media URL allowlisting, contact/newsletter validation, and product schema rules across the supported product types.

The temporary lockfile bootstrap workflow was removed after the initial lockfile was committed. The regular quality workflow now validates the committed lockfile, automated tests, TypeScript build, and production dependency audit without granting CI write access to repository contents.
