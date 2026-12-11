# Phase A validation

## Run locally

From the repository root, run `pnpm --dir web install --frozen-lockfile`,
`pnpm --dir web build`, and `pnpm --dir web preview`. Open the URL printed by
Vite, normally `http://127.0.0.1:4174/`. For a synthetic ZIP, run this from
`web` and select the generated file in the picker:

```sh
node --input-type=module -e "import { mkdirSync, writeFileSync } from 'node:fs'; import { fixture } from './scripts/synthetic-vehicle-fixture.mjs'; mkdirSync('tmp', { recursive: true }); writeFileSync('tmp/phase-a-synthetic.zip', fixture())"
```

For browser regression checks, build staging commit `10a7e19` with
`VITE_RELEASE_CHANNEL=beta` and copy its build to `tmp/phase-a-baseline`. Build
the candidate with the same setting. From `web`, run
`node scripts/check-phase-a-browser.mjs chrome edge firefox` with Playwright
installed and its Firefox browser provisioned. The optional `XPENG_PLAYWRIGHT`
environment variable points to a locally installed Playwright module.
Captures and test measurements are written to the ignored `tmp/phase-a-qa` folder.

## Owner checklist

- In a clean browser profile, import a ZIP. Open the five Simple pages and
  switch to Advanced while a specific journey or charge is selected.
- Repeat with an older history and a long history. Set a custom date range
  and a journey label or AC/DC filter, then switch modes and check both.
- In Car, add a reminder and a tariff. Export the history, reopen it and confirm
  they return with any existing labels, notes, GPX data and vehicle profile.
- Enable local history and reopen the same browser. Verify your import reminder
  date. Use a test Drive account for the opt-in save, restore and original ZIP
  archive checks. Disconnect when finished.
- Test missing readings and filtered-out records. Verify that estimated costs,
  battery capacity and range describe what their underlying data supports.
- Repeat in English and Portuguese, light and dark, metric and imperial, on a
  phone and a desktop. Navigate with the keyboard and check the visible focus.
- Open a mapped journey. Verify charts and elevation follow the route cursor.
  Confirm that Replay, Highlights, PDF and Data tools are still available.

## Interpretation and boundaries

The typical journey value is a median of eligible earlier trips. Charging
duration is compared with earlier sessions of the same AC/DC type. These are
historical comparisons. A journey cost is shown only when the period has
sufficient priced charging and a single currency. It apportions estimated
charging spend to the trip's net energy. Battery temperature groupings describe
the sessions observed and do not establish cause. Data freshness is based on
the latest available telemetry and the existing export-window estimate.

The initial Simple view covers the latest 30 days ending at the last
recorded date. Mode switches keep the current date range. An explicit saved
preference takes precedence. A completed or dismissed guide from an earlier
visit is used as the returning-browser signal when no mode has been recorded.

## What changed in the implementation

- `web/src/SimpleDashboard.jsx`, `simple-dashboard.css` and `simple-copy.js`
  implement the five Simple screens, their responsive layout and translations.
- `Dashboard.jsx`, `App.jsx`, `dashboard-preferences.js` and `styles.css` share
  navigation state and preferences. Advanced keeps its existing components.
- `dashboard-metrics.js`, `simple-dashboard-model.js`, `battery-health.js` and
  `ownership-metadata.js` use the existing snapshot and pricing rules. Missing
  capacity and grid energy are treated as unavailable.
- `web/scripts` and the GitHub workflows contain the synthetic regression
  checks. The version and lockfile identify the staging build.
- `README.md`, `CHANGELOG.md` and `docs` record the baseline, roadmap and
  validation.

## Candidate test results

- The existing web and Python suites ran before and after the implementation.
  The Phase A suite checks mode defaults, preference fallback, page routing,
  period boundaries, shared calculations, translations, missing signals and
  multi-currency estimates. The native suite includes 24 monthly shards and
  on-demand detail restoration. The legacy runtime tests cover early histories,
  and the native suite verifies the older native formats.
- Chrome, Edge and Playwright Firefox passed the Simple workflow at desktop
  and mobile widths. The browser test checks mode switching, search filters,
  selected journeys, AC/DC, Portuguese, dark mode and imperial units. It is
  desktop-based emulation. Physical phones and assistive-technology testing
  remain part of owner validation.
- Chrome passed an eight-ZIP import, an incremental import with a duplicate,
  a portable export and restore, and IndexedDB reopening with saved
  preferences. Drive remains covered by the mocked API suite. A real Google
  account and staging OAuth are part of owner validation.
- The Advanced Overview, Journeys, Charging and Battery content captures
  matched Beta 8 pixel for pixel in Chrome at 1440 × 1000 with the fixture.
  Advanced on small screens gains a visible mode switch.
- Browser request checks intercepted all external traffic. The Simple workflow
  made no external requests until the synthetic route was opened, when
  the existing OpenStreetMap tile origin was observed. No real data was used.
- Chrome's retained page JavaScript heap after garbage collection was
  approximately 9–15 MiB in the four Advanced screens. The candidate was
  within 0.1 MiB of baseline in this fixture run. This measures the page only
  and excludes worker memory and peak allocations.
- The staging production build completed. The npm audit found zero known
  advisories for the candidate lockfile. The public-tree audit passed on a
  clean export of the indexed candidate.
