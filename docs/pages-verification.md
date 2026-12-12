# GitHub Pages HTTPS verification

The Github Pages smoke workflow verifies the deployed main website at:
https://dreamkinru.github.io/drmO3man/

pages-smoke.cjs checks:
1. Seven HTML URLs respond with HTTP 200 and actual HTML.
2. External JS/CSS referenced by each entry page returns HTTP 200 and a non-HTML body.
3. At 1280 and 390 CSS pixels the campus loads the natively integrated SУС, Scan it, МУС/topology, flows and advanced modules with the expected content.
4. The knowledge catalog, global graph and assessment are reachable.
5. The DOM has zero iframe elements, the page has no horizontal overflow, and Chromium reports no uncaught exceptions, failed requests or console errors.
6. Evidence is emitted as reports/pages-smoke.json, uploaded even on failure, and timings appear in the GitHub Actions job summary.

The Pages workflow runs on a push to main or manual dispatch. The pull request
workflow runs spa-test.cjs against its exact checkout SHA before merging. A PR
cannot validate its own unpublished Pages changes; the deployment must be
checked again on the merge commit after Pages updates.

Existing stand-alone practice URLs and legacy/index.html remain accessible for
backward compatibility, but they are not nested in the new SPA.

No PDF or raster assets are published and the workflow has read-only permissions.

## Release candidate and verification isolation

- Pull requests are tested on their exact checked-out SHA. The generator `tools/generate-build-info.cjs` requires `git rev-parse HEAD === GITHUB_SHA`; the UI labels this time as a CI checkout timestamp only, **not** a production build/deployment timestamp.
- Browser CI includes a downloadable `drmlthelper-preview` artifact containing real desktop/mobile Chromium dashboard screenshots and static site files. This is a local HTTP preview, not a hosted GitHub Pages deployment.
- The current published site continues to represent main, not Draft PR #17. Do not claim Pages verification for PR until a permitted deployment has actually happened.
- After separate permission to merge and Pages publish, run the existing `GitHub Pages HTTPS verification` workflow on the published main revision and compare its reported live response with the deployed Git SHA. A successful pre-merge CI does not replace this check.

## Additional release evidence checks

The Browser workflow checks 11 real PNG screenshots: five viewport sizes (1440, 960 × 1648 to approximate reference aspect ratio, 768, 390, 320 CSS pixels) in both dark/light themes, plus 844 × 390 landscape. `tools/verify-preview-evidence.cjs` validates PNG signatures, sizes, different byte hashes for both themes, source SHA and checkout-generated timestamp, and writes `reports/preview-manifest.json`. This is a **visual-regression evidence manifest**, not a pixel-perfect approval or a hosted deployment.

The 320px expanded rail must overlay the main panel without reducing its usable width. CI also checks 480px short-height and 844×390 landscape, with independently fixed header and footer and viewport-contained critical cards. The production Pages publish still requires a verified deployment path; pre-merge artifacts alone are never described as live.

## 2026-12-12 — protected Pages release attempt (PR #17)

- Source HEAD `0c233ddbbc670a8c129140a893f2e50180bfff73` had **four successful independent Browser/Knowledge checks**. The [publish run 48984445681](https://github.com/dreamkinRU/drmO3man/actions/runs/48984445681) successfully completed `verify-and-package`, including knowledge validation, responsive Chromium, screenshots, manifest and Pages artifact upload.
- The `deploy` job finished **failure without executing its steps**. GitHub returned no downloadable job log (storage blob not found); the published-source or `github-pages` environment restriction is suspected but **not confirmed**. `live-verification` was skipped. No claim is made that the public URL serves this Draft revision.
- The Pages publishing workflow remains opt-in: a `workflow_dispatch` event (where available), or a deliberate new commit with `[publish-pages]` in the message. Ordinary Draft pushes do **not** retry a known-blocked deployment or add failed release checks.
- Before retrying, verify repository Settings → Pages (source: GitHub Actions) and Settings → Environments → github-pages (deployment branch policy permits this feature branch). GitHub repository administration was not mutated through the connector. Alternatively merge to main **only upon separate authorization**, then use the existing post-deploy Pages smoke checks.
- Keep the live site at its current revision until an authorized Pages deployment actually passes `live-verification`. `main` and Draft state remain unchanged.
