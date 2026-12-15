# GitHub Pages deployment

## Before updating main

Keep production on its existing origin and use the existing Google Cloud configuration. The production workflow accepts only `josepinto1989/xpeng-analytics` on `main`. The staging repository has its own workflow and separate application storage keys. Both sites share a browser origin, so use isolated test profiles. The default local build disables Drive.

Before promotion, verify account switching, private writes and blocking of shared folders with two isolated Google test accounts on an authorised test origin. See the [Drive scenarios](audit/RC4_MANUAL.md). Simulated services alone cannot establish what Google exposes under `drive.file`. For 3.0.0 the project owner approved publication with Drive enabled while real account switching and permissions tests remain pending. The release notes and both user guides disclose this limitation. Track these tests separately from automated results. Do not change Google Cloud or use personal files for tests.

Preserve the deployed commit, the live files and their checksums. Follow the [recovery procedure](audit/RC4_RELEASE_PLAN.md) if needed. Keep the read-only recovery package available at the same origin and path. Export current and previous histories separately and recover on a compatible 3.0 build. Reverting the app to 2.8 can lose newer fields.

The site is built and deployed by `.github/workflows/pages.yml` whenever the
`main` branch changes. The workflow audits the public tree, runs the Python and
browser tests, builds the static application, and deploys only `web/dist`.

## One-time repository setting

In **Settings → Pages → Build and deployment**, select **GitHub Actions** as
the source. A successful workflow publishes the project at:

`https://josepinto1989.github.io/xpeng-analytics/`

The Vite build uses relative asset paths, so the application and its Web Worker
remain functional below the repository subpath.

No backend, hosted database, analytics, or telemetry is part of this
deployment. Optional Google Drive backup communicates directly between the
browser and Google's APIs after user authorisation.

## Google Drive build configuration

Preserve the existing Actions repository variable `GOOGLE_CLIENT_ID`. The Pages
workflow exposes it only as the public `VITE_GOOGLE_CLIENT_ID` build value. The
OAuth client must list `https://josepinto1989.github.io` as an authorised
JavaScript origin and the Drive API and consent screen must be enabled. See
[`GOOGLE_DRIVE_SETUP.md`](GOOGLE_DRIVE_SETUP.md). Never add a client secret.
