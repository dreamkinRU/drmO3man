# GitHub Pages HTTPS verification

The GitHub Pages HTTPS verification GitHub Actions workflow runs the
browser test in pages-smoke.cjs against the **published** public website,
not against an Actions artifact or the PR preview.

Expected base: https://dreamkinru.github.io/drmO3man/

Checks:

1. HTTP 200 and actual HTML for all seven public entry pages.
2. HTTP 200 and non-HTML payloads for all external JS/CSS referenced by those pages.
3. Desktop 1280px and mobile 390px opening the shared campus.
4. Links between the shared campus and SУС, Scan it, topology, flows, and advanced practice pages using real iframes.
5. Presence of global graph and training assessment, plus browser request failures, HTTP errors, uncaught errors, and console errors.
6. Evidence JSON (reports/pages-smoke.json) uploaded even if verification fails, plus job summary and elapsed times.

A PASS on a pull request confirms that the **currently deployed main Pages site**
works. It does **not** prove that the PR branch's changed files have been deployed.
Use the normal local Chromium suite for PR changes and the workflow's **push to
main** run for the final post-deployment check. There may be a Pages publication
lag; a 404 or stale page is a FAIL, not something to silently waive.

The workflow has contents: read only. It never writes to the production
warehouse services or changes GitHub Pages settings. It does not publish
PDF or raster assets. It is also available for manual dispatch.
