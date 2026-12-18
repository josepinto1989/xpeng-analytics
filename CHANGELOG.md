# Changelog

## 3.1.2 — 2026-12-18

- Select a charging location and price. A blank tariff name defaults to the location. Edit an existing tariff without duplicating it or losing its assigned charging sessions. Edits also affect earlier sessions using that tariff.
- Tariffs and manual charging costs accept decimal commas and points. Invalid entries show a message and preserve the saved price. A confirmation appears when the open history reflects the change.
- Explicit session tariffs take priority. Automatic selection prefers the active tariff for the location, then its most recently added tariff, then the active fallback. Free and manual costs retain priority.
- Google Drive settings, OAuth, permissions and the history format are unchanged.

## 3.1.1 — 2026-12-16

- Save automatic backup, original XPENG ZIP archiving and GPS archiving choices in each .xpeng history. Select your options once after updating from 3.1.0.
- Confirm the connected account and the saved choices together when reconnecting or opening another history. Declining keeps transfers off for that session. Opening a file alone cannot start a transfer.
- If automatic backup is off, update the Drive copy manually. Export a new file to update a downloaded copy. OAuth, Drive permissions and ZIP retention rules are unchanged.

## 3.1.0 — 2026-12-16

- Open **Overview → Explore** for monthly, annual and lifetime driving stories. Personal records include dated achievements. On this day brings back journeys and charging sessions from previous years.
- Swipe between cards or tap the centre to play or pause. Save exports a 3240 × 4050 PNG without exact dates, locations, identifiers or costs.
- Compare driving energy with fuel using editable defaults of 7 L/100 km and €1.80/L. Estimates require daily coverage, measured energy and all sessions priced in one currency. The average cost per kWh delivered to the battery accounts for charging losses.
- Add THB and AUD. Set the local fuel price per currency. There is no automatic conversion. Avoid saving histories with these new currencies in older versions.
- Keep the 3.0.6 history format, Google Drive workflow, OAuth client and permissions. No manual migration is required.

## 3.0.6 — 2026-12-16

- Restore the 2.8 date policy for automatic ZIP cleanup. With original ZIP archiving enabled, the next XPENG ZIP import reviews the entire matching archive, even when the file is a duplicate.
- Prefer one day of overlap, preserve continuous coverage and keep files with unknown dates. The actual overlap depends on the available exports.
- Move fully covered ZIPs to Drive trash without comparing CSV rows. Repeated or out-of-order timestamps no longer block automatic cleanup. ZIPs with covered dates may contain unique readings. Keep separate originals if you need every measurement.
- Preserve the manual comparison option, the two-history backup policy, GPX files, OAuth settings and recovery checks.

## 3.0.5 — 2026-12-15

- Preserve distinct GPS segments from older histories when several segments share one GPX source. Repeated refreshes retain their stored identifiers and trimming choices.
- Keep existing route selections when an alternative GPS recording would displace them. Continue verifying source checksums, measurements, GPS coordinates, timestamps and trim settings before accepting a rebuilt history.

## 3.0.4 — 2026-12-15

- After verifying a save, the app keeps the latest two matching history backups and moves older matching copies, including existing ones, to Drive trash. It checks the new file checksum, vehicle model and source hashes. Unverified copies stay in place.
- When you enable ZIP archiving, the app automatically downloads overlapping ZIPs for local comparison after archiving. It prefers one day of overlap and moves redundant ZIPs to Drive trash only after verifying all recognised data rows against retained files. Each distinct GPX is kept.
- Distinguish date coverage, missing samples, changed values, GPS and activity mismatches during reprocessing. Failed checks leave the current history intact.

## 3.0.3 — 2026-12-15

- Restore Drive folder lookup by ID or name for history, ZIP and GPX uploads. Remove the dependency on detailed owner and permission records that could block backups with D-MAIN-OWNER.
- Check the current destination directly. Preserve separate history versions, session consent and the optimized ZIP workflow.

## 3.0.2 — 2026-12-15

- Verify an existing XPENG Analytics folder using a top-level Drive search when reading My Drive root metadata returns an access or missing-file error.
- Keep owner, sharing, folder identity and account checks. Add local diagnostic codes to sync warnings.

## 3.0.1 — 2026-12-15

- Restore reprocessing from optimized 2.8 ZIP collections, with measurement and GPS checks before activation.
- Prefer one day of overlap for RAW retention. Compare complete CSV rows and require explicit confirmation before moving redundant ZIPs to Drive trash.
- See [upgrade instructions](docs/RELEASE_NOTES_3.0.1.md).

## 3.0.0 — 2026-12-15

- Google Drive remains enabled. Account switching and folder permissions were tested in simulation. Validation with two real accounts is pending.

- Added Simple and Advanced views, charging analysis, XOS comparisons and clearer daily energy coverage.
- Preserved older histories with index updates, optional reprocessing from original files, recovery copies and protection against stale local writes.
- Added account and sharing checks for Drive backups, separate upload choices and versioned saves.
- Restored the optional Ko-fi link on the landing page, both dashboards, mobile settings and footers.

See the [upgrade and recovery instructions](docs/RELEASE_NOTES_3.0.md).

## 3.0.0-rc.4 — Local candidate

- Pause Drive writes if ownership, hierarchy or sharing cannot be verified. Recheck before each upload chunk and after completion. Keep read-only recovery available and retain drive.file.
- Restrict independent Pages staging to an explicitly configured organization and manual deployment. No OAuth client or external map tiles in that preview.

## 3.0.0-rc.3 — Local candidate

- Separate preview storage and disable Drive in staging. Reject stale local saves and keep a previous copy.
- Bind Drive writes to a verified account and fresh consent. Preserve earlier backup files and unique originals. Each version consumes quota.
- Add read-only recovery, retain v8 metadata and keep the Route Planner and XOS corrections.
- Check vehicle identity and ZIP integrity. Reconcile monthly boundaries, report missing energy, preserve midnight tariff limits, total elapsed seconds and handle WebKit persistence.

See [release conditions](docs/audit/RC3_READINESS.md).

## 3.0.0-rc.2 — Staging candidate

- Comparison arrows follow the displayed number. The accompanying assessment explains when a change is favourable. Unchanged values and unavailable comparisons have distinct states.
- Consumption in kWh/100 km and efficiency in mi/kWh use separate percentage calculations. Summaries, comparisons, charts and usage reports keep missing readings separate from measured zeroes.
- The personal consumption curve fits its available width on small screens, including the last speed band and its tooltip.
- Light theme text has stronger contrast for period labels, supporting text, adverse changes, missing comparisons and tyre pressures.

See the [candidate notes](docs/RELEASE_NOTES_3.0.md), [validation record](docs/design/RC2_VALIDATION.md) and [3.1 backlog](docs/design/BACKLOG_3.1.md).

## 3.0.0-beta.23 — Owner feedback and interface refinements

- Simple Overview shows the dates and observation count used by the distance and energy chart, with a choice to show the full selected period.
- Vehicle selection is in Settings. Battery compares observed usable capacity with the published usable reference for the selected version, where available.
- Charging has combined type and location filters, visible Charging Lab tools and stable loading and empty states. Older histories prepare charging details without rebuilding unrelated analytics for the month.
- Lifetime Highlights opens over the current screen and retains image export. Settings and Highlights support Escape and backdrop dismissal. Optional sections use a shared disclosure header.
- Simple indicators use short transitions with reduced-motion support. The energy flow and monthly story are separate design experiments.

## 3.0.0-beta.22 — Navigation and history verification

- Global search has a native dialog, a dedicated Close button and keyboard selection with announced results.
- The keyboard shortcut to skip to the dashboard stays visible above the staging banner.
- Added browser coverage for editing, exporting and restoring journey groups, notes, custom charts and maintenance reminders.

## 3.0.0-beta.21 — Staging validation candidate

- The vehicle card uses the latest valid observation for each reading, using trip and battery samples alongside charging sessions.
- Improved light-theme form control contrast and refined the local component gallery on small screens.
- Expanded browser checks and documented how to find the main tools in both modes.

## 3.0.0-beta.20 — Product redesign candidate

- Reworked Simple Overview, with a period observation, a combined distance and energy chart, and links to recent journeys and charges.
- Added dated vehicle readings to both modes and retained the underlying history, import and local backup flows.
- Reorganised Advanced navigation and separated charging, battery, driving and ownership tools into workspaces. Moved XOS comparison to My XPENG with a shortcut from Trends.
- Updated the tutorial and Settings, including responsive layout and keyboard navigation. Added a local component gallery and a privacy-preserving analytics parity check.

## 3.0.0-beta.19 — Phases G–K

- Added battery exposure, equivalent cycles and DC charging history for the selected period.
- Added a dated XOS change log with equal before/after comparison windows.
- Added historical AC/DC charging strategy comparisons and range added per minute.
- Added dated vehicle configurations, a cost ledger and cost per distance with energy coverage checks.
- Added local comparison against an imported consumption-curve JSON.

## 3.0.0-beta.18 — Phase F

- Added a personal range simulator to Advanced Battery with a selectable starting charge and arrival reserve.
- Uses period-average consumption or observed steady-speed bands with an optional battery temperature filter. Supports usable-capacity and consumption overrides for what-if scenarios.

## 3.0.0-beta.17 — AC charging simulation exports

- Export AC charging scenarios and curve bands using the same calculator inputs as DC, including the station limit and energy price.

## 3.0.0-beta.16 — DC charging simulation exports

- Export a DC charging scenario with the selected charge window, station limit, input power by battery band, efficiency, price and calculated time and cost.
- Generate HERE and TomTom charging-curve parameter fragments when the battery capacity and full observed curve are available.

## 3.0.0-beta.15 — Phase E

- Export the personal consumption and charging curves locally as CSV, JSON, SVG or PNG.
- Copy an approximate ABRP reference value and documented HERE and TomTom consumption parameters when the selected period contains enough suitable data.

## 3.0.0-beta.14 — Phase D

- Added a personal consumption curve based on steady-speed driving, with filters for context, battery temperature and GPX gradient.
- Shows distance, trips, telemetry coverage and sample confidence per speed band. Older portable histories can calculate the profile one month at a time.

## 3.0.0-beta.13 — Manual charging power

- Added a constant-power charging calculation alongside the historical curve, with editable efficiency.

## 3.0.0-beta.12 — Phase C

- Added a charging calculator using personal curves, available charger power and the selected charging filters.
- Shows time and historical spread, battery and grid energy, losses, cost and range added where the inputs support them.
- Reports partial curve coverage and identifies complete observed 0–10% sessions separately.

## 3.0.0-beta.11 — Phase B

- Added personal AC and DC charging curves with observed-peak and starting battery temperature filters.
- Added mean, median, P10/P90, session count, and a sample-based confidence score per battery band.
- Marked short interpolated gaps and calculate compact curves from older compatible histories on demand.

## 3.0.0-beta.10 — Phase A feedback

- Added compact daily distance, journey speed and battery power, and charging
  power and battery level charts to Simple mode.
- Added a parking battery-loss estimate based on sufficiently observed stops.
- Fixed the clipped Settings panel and the unused space in My Car imports
  and backups.

## 3.0.0-beta.9 — Phase A

- Rebuilt Simple mode around Overview, Journeys, Charging, Battery and My Car.
- Added plain-language summaries, recorded history comparisons, backup status,
  and direct links from a journey or charge into Advanced.
- Kept a shared history, period, record selection and compatible list filters
  when switching modes. Remembered mode, language and units on the device.
- Moved the map into an optional journey view and kept elevation below it.
- Updated the build and legacy runtime dependencies to address audit findings.
- Added the dedicated 3.0 roadmap and synthetic regression checks.

## 3.0.0-beta.5 — 2026-11-08

- Rebalanced Simple mode to show useful analysis without exposing the complete technical dashboard.
- Added distance and energy charts plus five key metrics to the Simple overview.
- Added journey energy metrics, synchronised speed and power charts, and the GPS map.
- Added complete charging-session metrics and the power/SOC curve.
- Added range, parked draw, parked loss, and estimated capacity to the Simple battery page.

## 3.0.0-beta.4 — 2026-11-08

- Added a default Simple mode with focused Overview, Journeys, Charging, and Battery screens.
- Kept the complete existing product available through an always-visible Advanced mode.
- Added an XPENG vehicle and usable-battery profile stored with portable history metadata.
- Added an estimated battery-condition report with confidence, evidence, official/reference capacity, and explicit non-BMS disclaimers.
- Updated the version 3 roadmap for validation before production.

All notable public changes are documented here.

## 3.0.0-beta.3 — 2026-11-06

- Refined the complete dashboard palette in light and dark modes, replacing
  harsh pure black/white surfaces with calmer graphite and off-white layers.
- Unified cards, filters, forms, buttons, record lists and settings across all
  specialist pages so they follow the Driver Cockpit visual language.
- Reduced unnecessary card height and page spacing while preserving chart and
  table readability.
- Fixed sidebar groups so the active group can be collapsed and opening one
  group automatically closes the previously open group.
- Strengthened keyboard focus visibility throughout the dashboard.

## 3.0.0-beta.2 — 2026-11-05

- Completed the Driver Cockpit light palette so the complete shell, Home
  dashboard, vehicle pulse, timeline and detail panels now switch consistently.
- Persisted the selected light or dark appearance in the browser, with a safe
  session-only fallback when browser storage is unavailable.

## 3.0.0-beta.1 — 2026-11-04

- Introduced the staging-only Driver Cockpit visual direction with a calmer,
  dark graphite interface and clearer information hierarchy.
- Reorganised the dashboard around five primary areas: Home, Driving, Energy,
  Vehicle, and Reports, while retaining every existing specialist page.
- Rebuilt Home around period distance, efficiency and charging cost, a combined
  performance chart, a vehicle-pulse summary, and a recent activity timeline.
- Kept the existing `.xpeng` format, original ZIP/GPX retention, Google Drive
  backup, local history, import pipeline, reports, exports and calculations
  unchanged.
- Published this redesign only to the Beta channel for validation; the official
  2.8 release remains untouched.

## 2.8.0 — 2026-11-04

- Added a data-protection centre, Charging Lab, parked-energy investigator,
  and side-by-side period comparison.
- Added journey places, purposes, comments, local suggestions, time-of-use and
  location tariffs, manual charging costs, and owner reminders.
- Added route colouring, synchronised elevation, improved battery-confidence
  guidance, tyre observations, and optional front/rear motor analysis.
- Refined navigation, dashboards, responsive layouts, accessibility, and
  journey-map performance while keeping specialist tools available.
- Added an advanced local ZIP export with consolidated operation, energy, and
  status CSVs, a manifest, and SHA-256 checksums.
- Added processed journey and charging CSV exports that respect the visible
  period and list filters.
- Preserved compatibility with existing `.xpeng` histories and kept all new
  analysis and exports local to the browser.

## 2.8.0-beta.2 — 2026-11-04

- Reduced the oversized Advanced data export action to a compact button that
  follows the established Data-page hierarchy.
- Added processed journey CSV export for the currently visible period, search,
  and classification filters, including energy, consumption, GPS, manual-group,
  label, purpose, and calculated average-speed fields.
- Added processed charging CSV export for the currently visible period, AC/DC,
  and location filters, including SOC gain, energy, losses, efficiency,
  temperatures, range, tariff, and estimated-cost fields.
- Protected text cells in the processed exports against spreadsheet formula
  execution while preserving numeric values for analysis.

## 2.8.0-beta.1 — 2026-11-04

- Added a local advanced export that creates one ZIP containing consolidated
  operation, energy, and status CSV files plus a JSON manifest.
- Added per-file SHA-256 checksums, UTC and Unix timestamps, source-alias
  documentation, and explicit lists of empty, unknown, unsafe, or sensitive
  columns omitted from the consolidated export.
- Built the CSV package month by month in the import worker so long histories
  do not require every detailed shard to remain expanded in memory at once.
- Protected spreadsheet text cells from formula execution while preserving
  negative telemetry values as numeric cells.
- Added clear warnings that consolidated telemetry may contain vehicle
  identifiers and should be handled like the original XPENG export.
- Published this CSV portion of Phase 22 only to the public Beta for owner
  testing; password-protected `.xpeng` histories remain the next implementation
  step.

## 2.7.6-beta.1 — 2026-11-03

- Fixed time-of-use charging costs to use the same browser-local session hour
  displayed by the application, including local daylight-saving rules.
- Expanded the privacy policy to cover optional original XPENG ZIP and GPX
  archiving, Drive retention, deduplication, and deletion controls.
- Improved accessible labels, panel heading order, footer touch targets, and the
  dashboard brand's accessible name.
- Collapsed optional journey notes initially so journey metrics and charts appear
  earlier, and removed the unused fifth cell from Charging habits.
- Clarified that the battery-capacity interval is an approximate observed range.
- Prepared a new release identity rather than reusing the earlier `v2.7.5` tag.

## 2.7.5 — 2026-11-02

- Added collapsible secondary dashboard sections and bounded scrolling for long
  technical tables, keeping the main metrics and charts immediately visible.
- Kept the journey map in view on larger screens while telemetry charts scroll
  independently beside it.
- Simplified the sidebar around six everyday tasks and moved specialist tools
  into compact, expandable groups.
- Improved spacing, typography, button sizes, focus states, card hierarchy and
  responsive navigation without replacing the established visual identity.
- Reduced unused space on the landing page and made file import the clearest
  primary action, with Google Drive presented as a secondary continuation path.
- Fixed chart-to-map synchronisation and removed repeated GPS timestamp sorting
  from every pointer movement, making journey exploration smoother.
- Fixed absent telemetry being treated as zero in several vehicle, battery,
  tyre and trend availability checks.
- Fixed front-motor chart bins using a single sample instead of the full bin,
  improved long-history detail loading, and allowed a failed detail request to
  be retried.
- Added Phase 18 and Phase 20 checks to the default regression suite.

## 2.7.0-beta.3 — 2026-11-02

- Reworked journey analysis into a responsive cockpit layout: on wide screens
  the GPS route and elevation remain visible while telemetry charts scroll in
  the adjacent column.
- Kept the existing vertical layout on narrower screens and reduced the map
  footprint inside the cockpit without hiding route controls or synchronisation.

## 2.7.0-beta.2 — 2026-11-02

- Fixed route colouring when GPX speed is absent or the GPX and XPENG clocks
  do not exactly match.
- Fixed the journey cursor alignment used by the route marker and elevation
  profile, with a progress-based fallback for clock-shifted recordings.
- Added a visible route-colour legend and stopped treating missing telemetry as
  zero-valued telemetry.

## 2.7.0-beta.1 — 2026-11-02

- Added journey-route colouring by speed, power, regeneration, or estimated
  instant consumption, using only metrics genuinely available for the trip.
- Added GPX elevation profiles synchronised with the existing journey-chart
  cursor and map position.
- Added optional front, rear, and observed AWD motor views; absent motor
  signals remain hidden rather than being inferred.
- Added a statistical capacity interval to battery-confidence results and
  cautious tyre-pattern observations for pressure loss and imbalance.
- Kept Phase 20 isolated to the public Beta channel.

## 2.6.0-beta.1 — 2026-11-02

- Added optional journey origin, destination, purpose, and comments, including
  local suggestions based on previously confirmed journeys and GPS or trip
  patterns.
- Added flat, time-of-use, and location-specific electricity tariffs, plus
  free charging and manual session costs.
- Added the My XPENG workspace with cost summaries and maintenance, tyre,
  inspection, insurance, and odometer reminders.
- Included the new ownership fields and cost sources in CSV exports and global
  search while preserving compatibility with existing `.xpeng` histories.
- Published this phase only to the public Beta channel; production remains
  unchanged.

## 2.5.1-beta.1 — 2026-11-02

- Reworked the Parked Energy investigator into a compact four-card summary.
- Reduced the investigator chart height and tightened its responsive layout so
  the pattern chart and stops to review remain visible together more often.
- Kept the Phase 18 public Beta isolated from the stable production website.

## 2.4.0 — 2026-10-27

- Added personal, business, commute, and custom journey classification plus
  home, work, public, and custom charging categories.
- Added reusable electricity tariffs and local estimated charging costs by
  session, period, distance, and category.
- Added labelled journey and categorized charging CSV exports, report chart
  selection, Lifetime Highlights, and monthly-summary options to PDF reports.
- Added GPS CSV import, ZIP discovery, clock/coverage diagnostics, and a
  software-estimated urban/road/motorway context while keeping GPS optional.
- Added portable-history version 8 for ownership metadata and transparent
  recalculation of older Google Drive histories from retained RAW sources.
- Drive refresh now verifies continuous RAW coverage, preserves GPS and
  personal metadata, processes source files one at a time, and replaces the
  backup only after a successful rebuild.
- Added real progress for large resumable Drive uploads and a clear warning to
  keep the tab open while the backup is running.
- Improved recovery after worker or network failures and prevented an
  unacknowledged Drive upload chunk from being treated as complete.
- Improved landing-page accessibility, contrast, form labelling, and crawler
  metadata without changing the established visual layout.

## 2.3.0 — 2026-10-27

- Added a fullscreen Lifetime Highlights view with top speed, peak drive power
  in kW and hp, longest journeys, strongest measured forces, highest charging
  power, recovered energy, and a conservative observed 0–100 km/h result.
- Added a locally generated PNG highlights card suitable for sharing.
- Quality alerts now open collapsed, show the date and affected distance for
  odometer gaps, and can be dismissed, cleared, or restored without changing
  the underlying vehicle history.
- Personal observations can be marked as seen and restored later.
- Added daily movement and AC/DC charging charts to monthly summaries.
- Added All, AC, and DC filters plus clearer colour labels to charging history.
- Added average consumption to the driving-context comparison table.
- Google Drive backup status now shows the exact save date and time.
- Rebuilt the first-use guide around the current navigation, filters,
  Highlights, Quality, Data, backup, and settings flows.

## 2.2.2 — 2026-10-27

- Keep only the latest processed `.xpeng` backup in Google Drive; obsolete
  recovery copies are moved to Drive trash after the next successful save.
- Preserve newly imported XPENG ZIP and GPX source files in the active browser
  session so enabling Drive source archiving later can upload them without a
  second import.
- Show each imported ZIP's observed date range and keep long session/Drive
  file lists inside scrollable panels.
- Detect likely missing XPENG telemetry when the odometer advances across a
  recording gap, and explain that official exports can omit or split journeys.
- Reprocess an already-known ZIP once when an older `.xpeng` history needs the
  new coverage analysis; later imports of that ZIP are skipped as before.
- Reduce noise in Quality by consolidating repeated monthly parser notices and
  treating safely removed values as informational rather than critical.
- Include manually combined journey names in global search and compact the
  four sidebar utility actions into an icon grid.

## 2.2.1 — 2026-10-27

- Reduced the preferred overlap between retained original XPENG ZIP exports
  from four days to one day, reducing Google Drive storage while continuing to
  prioritise complete observed coverage.
- Existing `Raw Files` archives are evaluated again after the next successful
  original ZIP import. Redundant files are moved to Drive trash, and the
  updated retention state is preserved in the portable `.xpeng` registry.
- Updated the Drive settings text, privacy information, user guides,
  architecture notes, and automated retention tests for the new policy.

## 2.2.0 — 2026-10-27

- Added an automatic original-export retention registry. Each imported XPENG
  ZIP is recorded in the portable `.xpeng` history with its SHA-256 digest,
  filename, byte size, observed coverage, row count, and Drive retention state.
- Renamed the original XPENG export destination for new users to
  `XPENG Analytics/Raw Files`. Existing `Original XPENG exports` folders remain
  supported and are reused without moving user files.
- Kept every retained ZIP byte for byte as supplied by XPENG. After a newer
  original is safely uploaded, the app selects the smallest practical set of
  source files that preserves the complete observed time range, preferring
  four days of overlap between adjacent exports.
- Added conservative handling for exports without trustworthy coverage: they
  are always retained. Duplicate ZIPs continue to be skipped by SHA-256.
- Replaced redundant originals by moving them to Google Drive trash, where
  they remain recoverable, while preserving their registry entries and all
  already imported telemetry in the `.xpeng` history.

- Added portable-history version 7 with independently compressed monthly
  telemetry shards. The dashboard keeps compact cross-month summaries and
  record indexes in memory, then restores detailed journey, charging, replay,
  and route data only for the selected month.
- Added transparent migration of `.xpeng` versions 3–6 to the segmented v7
  layout, continued import of new overlapping XPENG ZIPs, and preservation of
  recent unmatched GPX recordings for later automatic matching.
- Added a synthetic 24-month regression test plus a real v5 migration check.
  The real 14.49 MiB test history opens as two lazy monthly shards; its compact
  dashboard contains no detailed trip series until a record is requested.
- Added a dedicated Insights area with personal-baseline anomaly observations,
  automatic monthly summaries, and seasonal comparisons.
- Added a data-coverage calendar for journeys, charging, parked telemetry,
  tyre observations, and matched GPS, with partial coverage shown explicitly.
- Added battery-history trends with sample counts, observation periods, and
  confidence states for calculated capacity, relative SOH, efficiency,
  temperature, and usable range.
- Added local global search across journeys, charging sessions, dates, saved
  charts, sections, and relevant settings, including keyboard navigation and
  direct opening of matching records.
- Added privacy-safe PNG cards for selected insights. Default exports omit
  coordinates, route shapes, filenames, exact timestamps, and internal IDs.
- Expanded optional Google Drive backup with the connected account, backup
  time, size, telemetry coverage, and history-format version.
- Added transparent restore selection for the current Drive backup and up to
  three earlier recovery copies created before successful replacements.
- Added explicit coverage-gap warnings, improved quota and rate-limit errors,
  and resumable-upload recovery after an interrupted transfer.
- Kept automatic Drive updates opt-in and limited to the authorised browser
  session after successful XPENG ZIP, GPX, history, or saved-chart changes.
- Added a separate, disabled-by-default option to archive successfully imported
  original XPENG ZIPs byte for byte in Google Drive. Duplicate ZIPs are skipped
  by their locally calculated SHA-256 digest and never mixed with `.xpeng`
  recovery copies.
- Added an original-export list with coverage, size, download, and explicit
  deletion controls, plus a separate opt-in archive for recognised GPX files
  and GPX ZIPs containing precise location data.
- Added non-destructive manual journey groups. Users can combine two or more
  XPENG journeys, analyse the complete outing or each original segment, and
  see charging sessions detected during the stops between them.
- Saved manual group definitions in portable-history version 6 and later so local,
  persistent, exported, and Google Drive histories keep the same structure.
- Added synthetic tests for coverage, battery history, anomalies, monthly
  summaries, seasonal comparisons, global search, and insight-card privacy.
- These changes passed the complete browser and Python test suites, public-tree
  audit, and production build before the public release. Some of the newest
  functionality remains under wider real-world validation.

## 2.1.3 — 2026-10-21

- Added the complete vehicle-telemetry date range beneath the XPENG Analytics
  logo, so the current history coverage remains visible throughout the app.
- Added the same compact, localized date range to mobile navigation.

## 2.1.2 — 2026-10-20

- Keep complete GPX recordings that do not yet match an XPENG journey when
  they end within five days of the newest imported vehicle telemetry, including
  recordings newer than the available XPENG export.
- Automatically retry those retained recordings whenever newer XPENG ZIPs are
  added, so a route recorded today can be matched after the delayed vehicle
  data becomes available.
- Remove old unmatched coordinates from new `.xpeng` exports once vehicle
  telemetry has advanced more than five days beyond them, while preserving
  lightweight import provenance.

## 2.1.1 — 2026-10-19

- Changed journey telemetry axes and tooltip headings from elapsed minutes to
  the actual local time of each recorded sample.
- Made journey details more compact so the route map and charts are easier to
  compare without excessive scrolling.
- Moved **Technical highlights** above the journey map and reduced unused
  spacing in journey metric, chart, and map panels.
- Kept the compact layout scoped to Journeys, including a separate mobile
  adjustment, so other dashboard pages retain their existing presentation.

## 2.1.0 — 2026-10-18

- Added optional Google Drive backup and restore using Google Identity Services
  and the limited `drive.file` permission, with no application backend or
  stored access token.
- Added a visible XPENG Analytics Drive folder, resumable `.xpeng` uploads,
  restore on another computer, explicit connect/disconnect controls, and
  optional automatic updates while the current tab remains authorised.
- Reworked the landing page so file import, remembered local history, and
  Google Drive restore are immediately visible without an unused empty-state
  dashboard panel.
- Reorganized journey and charging details into stacked full-width charts with
  synchronized time inspection and a sticky record list for faster comparison.
- Added a public About page describing the project's purpose, capabilities,
  independent status, and local-first data model.
- Version 2.0 was kept as an internal release candidate; these changes and the
  complete 2.0 feature set are being released together as 2.1.

- Added opt-in persistent local history in IndexedDB, automatic restoration on
  the same browser profile, visible storage details, permanent deletion, and
  configurable 7-, 15-, 25-, or 30-day local import reminders.
- Added long-term monthly trends for distance, consumption, indicated range,
  estimated capacity, relative SOH, parked use, charging, and tyre pressure.
- Added explicitly unofficial urban-, road-, and motorway-style driving
  estimates based on short telemetry blocks, with confidence and energy data.
- Added optional GPX and GPX-in-ZIP import from the Data page, automatic
  timestamp matching, all-day recording segmentation, duplicate selection,
  optional route-end trimming, and OpenStreetMap journey maps.
- Synchronized journey charts with the matched map position and added optional
  local route traces to PDF reports.
- Added the `.xpeng` version 5 format, preserving compressed telemetry, matched
  GPS routes, import provenance, integrity checks, and allow-listed personal
  chart definitions in one portable file.
- Added **My charts**, with guided data selection, live previews, five chart
  types, daily or monthly grouping, unit conversion, and saved-chart editing,
  duplication, reordering, and deletion.
- Added an interactive journey replay with a three-month journey calendar,
  seeking, compressed gaps, 1x/2x/3x/5x/10x playback, synchronized analytical
  charts, and a timestamp-following GPX map when available.
- Added a lightweight generic vehicle reconstruction with observed speed,
  power, accelerator, brake, steering, gear, door, window, and boot states.
  Brake lamps use the recorded brake signal; low beams are a clearly visual
  day/night approximation when no lighting signal is available.
- Added a useful no-GPS replay layout so vehicle telemetry and playback remain
  available without a route recording.
- Added an optional, local driving-personality easter egg derived from the
  already calculated driving observations.
- Reorganized desktop and mobile navigation into clearer groups, kept data
  import one click away, and consolidated language, theme, units, tyre pressure,
  and help into one settings panel.
- Added a bilingual, keyboard-accessible first-use guide. Current histories do
  not interrupt returning users; older histories can introduce the new 2.0
  areas once, and the guide can always be restarted manually.
- Improved large-history responsiveness through lazy-loaded workspaces,
  deferred journey details, bounded visual samples, isolated modal state,
  reduced chart rebuilding, and optimized replay and map updates.
- Expanded automated coverage for onboarding, personal charts, GPX matching,
  replay timing and states, driving personalities, native-history round trips,
  translation parity, and browser import behavior.

## 1.8.0-beta.3 — 2026-10-16

- Unified later XPENG ZIP, GPX, and GPX-in-ZIP additions in one Data-page
  importer with file-type detection and drag-and-drop.
- Replaced manual route selection with fully automatic trip-level timestamp
  matching.
- Continuous all-day GPX recordings are clipped to actual XPENG driving
  intervals, excluding parked periods and unrelated movement.
- When multiple recordings cover the same trip, the strongest route is kept
  and overlapping alternatives are discarded automatically.
- Unmatched routes remain available during the current import session so a
  later XPENG ZIP can match them; only matched route slices are written to the
  portable `.xpeng` history.
- Added a start-page explanation that GPS routes can be added from Data after
  the first XPENG import.

## 1.8.0-beta.2 — 2026-10-16

- Fixed blocked OpenStreetMap tiles by allowing the origin referrer required by
  the official tile usage policy.
- Removed the background-map toggle and now loads the OpenStreetMap background
  automatically when a journey has a matched GPX route.
- Added chart-to-map synchronisation: hovering any journey telemetry chart
  highlights the temporally corresponding point on the GPS route.
- Optimised chart-to-map tracking by updating only the Leaflet marker once per
  animation frame and using an indexed timestamp lookup, instead of rendering
  the complete journey view for every pointer movement.
- Updated the map privacy notice and GPS documentation for the automatic tile
  requests.

## 1.8.0-beta.1 — 2026-10-16

- Added local GPX and GPX-in-ZIP import for optional journey routes.
- Added automatic time/distance/quality matching, confidence, duplicate-track
  selection, and manual correction.
- Added optional 100, 250, or 500 metre trimming at both route ends.
- Added local journey traces and an explicit opt-in OpenStreetMap background
  with attribution and privacy messaging.
- Added optional local GPS route diagrams to PDF reports.
- Added `.xpeng` version 4 with compressed, checksummed GPS blocks and manual
  matching metadata while retaining version 3 import compatibility.
- Added real-file browser validation and automated GPX/history regression
  tests.

## 1.7.0-beta.1 — 2026-10-16

- Added a dedicated Trends page with monthly distance, consumption, indicated
  range, estimated capacity, relative SOH, parked use, charging, and tyre
  pressure views.
- Added estimated urban-, road-, and motorway-style driving breakdowns using
  short telemetry blocks rather than whole-trip maximum speed.
- Driving-context estimates include distance, time, energy used, regenerated
  energy, consumption, and a confidence score.
- Context classification uses sustained speed, stops, acceleration, and
  braking, and is explicitly labelled as a software estimate without GPS or
  actual road identification.
- Existing legacy histories receive a low-confidence trip-level fallback while
  current `.xpeng` histories are recalculated from their full telemetry.

## 1.6.0-beta.2 — 2026-10-16

- Replaced the fixed 30-day update reminder with a user-selected interval of
  7, 15, 25, or 30 days.
- Added the calculated date of the next local reminder to the Data page.
- Kept the existing 30-day interval as the default for users upgrading from
  the first beta.

## 1.6.0-beta.1 — 2026-10-16

- Added an opt-in persistent local history stored in the current browser's
  IndexedDB storage, with automatic restoration on the next visit.
- Added automatic refresh of the saved history after successful ZIP imports.
- Added saved-size, last-save, and last-import information to the Data page.
- Added an optional local 30-day reminder to request and add a newer XPENG
  export without accessing or automating the user's XPENG account.
- Added an explicit action to permanently delete the browser-stored history.
- Persistent history remains disabled by default, local, unencrypted, and
  limited to one history per browser profile.
- Restricted GitHub Pages deployment to the public repository so the private
  staging repository runs quality checks without publishing a staging site.

## 1.5.1 — 2026-10-14

- Added a mobile-specific import profile while retaining the same telemetry,
  metrics, charts, and `.xpeng` history format used on desktop.
- Removed the conservative mobile memory projection that incorrectly rejected
  a 13.5 MB compressed, 317.5 MB expanded 30-day export before processing.
- Changed native ZIP and `.xpeng` imports to pass the selected `File` directly
  to the Web Worker and read only the required byte ranges.
- Replaced overallocated growing arrays with fixed-size column chunks, using
  smaller chunks on mobile and larger chunks on desktop.
- Reduced temporary allocations by parsing only the required CSV fields and by
  deduplicating already ordered timestamps while they are read.
- Replaced JavaScript sorting indexes with compact typed indexes for the rare
  exports whose timestamps are not ordered.
- Added regression tests for mobile Blob-based ZIP and `.xpeng` imports.
- Verified the full 30-day test export in a Pixel 9-sized Chrome profile: 3.43
  million rows, 126 trips, and 11 charging sessions completed with the full
  dashboard available.

## 1.5.0 — 2026-10-14

- Added Metric/Imperial display controls and an independent bar/psi tyre
  pressure selector to the sidebar.
- Synchronized the four technical charging charts and expanded their tooltip
  to show power, peak power, SOC, voltage, current, and battery temperature for
  the same instant.
- Expanded the PDF report with the highest-distance day, average and longest
  journey, regeneration share, AC/DC energy, and peak charging power.
- Added Miguel Pinto's authorship and the public application URL to every PDF
  page footer.
- Completed the colour accents across Driving, Charging, Battery, and Tyres
  summary cards.
- Added complete English and European Portuguese user guides and refreshed the
  public documentation for the release.
- Added a dedicated Tyres section and removed tyre-pressure views from the
  Battery section.
- Fixed clipped tyre-pressure axis labels so full kPa values are visible.
- Removed the fixed Lisbon timezone from charging habits and activity charts;
  time-based analysis now follows the browser's local timezone.
- Added AC/DC energy totals, session counts, a type breakdown chart, and
  distinct AC/DC colours in the energy-per-charge chart.
- Made recent journeys and charging sessions on the overview open the exact
  selected record in its detailed section.
- Synchronized all journey telemetry charts so one hover position reveals the
  same moment across speed, power, battery, temperature, forces, pedals,
  motor, and tyre-pressure views.
- Added an explicitly unofficial software estimate of driving profile based on
  accelerator use, high-speed share, and observed driving forces.
- Treat zero-only rotor-temperature signals as unavailable observations rather
  than reporting a physical temperature of 0 °C.
- Expanded each journey with lateral acceleration, steering angle, rear-motor
  torque and rotor temperature highlights.
- Added journey charts for driving forces, pedal inputs, rear-motor behaviour,
  and all four tyre pressures.
- Added maximum cornering to the driving summary.
- Added real-world versus XPENG range, tyre-imbalance, and trip
  temperature-versus-consumption charts to the battery area.
- Added a period energy-flow comparison to the overview.
- Added a readable signal-availability panel that explains which metrics each
  XPENG export can support.
- Extended native-engine round-trip tests for the new journey telemetry and
  availability metadata.
- Restored progressive multi-ZIP feedback so the complete dashboard is rendered
  after every imported file while the remaining archives continue in the
  background.
- Improved Firefox import performance by throttling progress messages,
  preventing unchanged charts from re-rendering, disabling repeated chart
  animations, and replacing per-sample allocations and binary searches with
  sequential aggregation.
- Made every main navigation tab return to the top of the page.

## 1.4.1 — 2026-10-14

- Replaced the subtle start-page upload controls with a large, familiar
  dashed drop zone that can be clicked or used directly for drag and drop.
- Kept multi-ZIP and automatic `.xpeng` history detection in the same control.

## 1.4.0 — 2026-10-14

- Added drag and drop to the start page for XPENG exports and histories.
- A single picker now accepts multiple Data Act ZIPs or one `.xpeng` history.
- When a history and ZIPs are selected together, the history is restored first
  and the additional exports are then merged into the same local session.
- Added clear validation for unsupported files and ambiguous selections with
  more than one history.

## 1.3.1 — 2026-10-13

- Ordered journey and charging-session lists explicitly from newest to oldest,
  including the recent items shown on the overview page.

## 1.3.0 — 2026-10-13

- Replaced the normal Python/SQLite import path with a streaming JavaScript Web
  Worker and typed columnar storage, while retaining the old processor only for
  version 1 and 2 history compatibility.
- Reduced the tested 30-day import from minutes to well under one minute on the
  development computer; exact performance still depends on the browser and PC.
- Added compact `.xpeng` history version 3 with per-column gzip compression and
  integrity checks. A 3.4-million-row test export produced an 11.6 MB history.
- Added driving analytics for speed, accelerator use, regeneration, g-g
  distribution, and notable dynamic events.
- Added charging-habit indicators, XPENG-indicated range, SOC and thermal
  ranges, tyre-pressure trends, and an hourly activity heatmap.
- Added conservative memory checks, detailed processing progress, and full
  European Portuguese and English copy for the new metrics.
- Added visible LogbooX credit and preserved its MIT notice in
  `THIRD_PARTY_NOTICES.md`.

## 1.2.1 — 2026-10-12

- Changed the default interface language to English in every browser while
  keeping European Portuguese available from the language selector.

## 1.2.0 — 2026-10-11

- Added a bilingual report area with a custom date range, distance,
  consumption, charging, and estimated cost summaries.
- Added fully local PDF generation with daily and charging-session details.
- Added an optional average energy price and report reference; calculated
  costs are clearly marked as estimates and not fiscal documents.

## 1.1.1 — 2026-10-11

- Added a direct link to the XPENG data-request portal on the start page.
- Clarified that importing XPENG data can take up to 20 minutes on some
  computers.
- Separated the charging and battery summaries into individual cards.
- Simplified public-facing copy in Portuguese and English while preserving
  the calculated-metric and privacy warnings.
- Removed the legacy-history compatibility note from the interface; legacy
  JSON.GZ import remains supported.

## 1.1.0 — 2026-10-11

- Added a custom date range shared by overview, journeys, charging, battery,
  and activity views.
- Expanded charging totals with total duration, maximum power, and explicit
  total estimated losses in kWh.
- Rebuilt battery and parked-use cards from the detailed private reference,
  while keeping capacity and SOH clearly labelled as calculated estimates.
- Added parked-power and daily parked-loss charts plus a more detailed stop
  table.
- Expanded activity with period totals and daily energy, charging-energy, and
  charging-session charts; fixed journeys by month and clarified its meaning.
- Added the Ko-fi action and displayed application version to the sidebar.
- Introduced compact `.xpeng` history version 2 with streaming XZ/LZMA2
  compression; legacy JSON.GZ histories remain importable.

## 1.0.0 — 2026-10-11

- First stable public release of XPENG Analytics.
- Local-only XPENG Data Act ZIP processing in the browser.
- Portable, unencrypted JSON.GZ history export and restore.
- Detailed overview, journey, charging, battery, activity, and quality views.
- European Portuguese and English interface.
- Light theme by default with an optional dark theme.
- Public privacy, security, contribution, and issue-reporting guidance.
- Automated quality checks and GitHub Pages deployment.
- Validated with a 30-day export and smoke-tested in Firefox, Chrome, and Edge.
