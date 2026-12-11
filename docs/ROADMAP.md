# Roadmap

The [3.0 roadmap](ROADMAP_3.0.md) tracks the new staging work alongside the
existing commitments below.

## Version 3 design track — Phase 24: Simple mode and battery report (Beta)

- [x] Make a simpler, owner-friendly experience the default without removing advanced analytics.
- [x] Keep a permanently visible Simple / Advanced mode switch.
- [x] Create focused Overview, Journeys, Charging, and Battery screens for Simple mode.
- [x] Rebalance Simple mode with essential charts and supporting metrics rather than an ultra-minimal summary.
- [x] Select the Analytical Workspace direction for the shared version 3 visual system.
- [x] Rebuild Journeys as the reference workspace: persistent record list, four priority metrics, a dominant route view, and Overview / Energy / Driving / Battery / Technical tabs.
- [x] Reuse the same Journey workspace in Simple mode with only the essential Overview content.
- [x] Default to the light theme while preserving each owner's saved theme preference.
- [x] Refine Simple Home, Journeys, Charging, and Battery after owner review.
- [x] Add Highlights and Replay to the Simple navigation without removing their full functionality.
- [x] Recover journey SOC from segment or telemetry detail when the aggregate is incomplete.
- [x] Add AC/DC filters and a dedicated temperature view to Simple Charging.
- [x] Keep the Simple sidebar controls visible on shorter desktop screens.
- [x] Limit Simple Journeys to GPS-matched routes and use a map-left,
  charts-right analysis layout with elevation directly below the map.
- [x] Consolidate classification and notes into a compact metadata drawer rather than permanent dashboard blocks.
- [x] Preserve the complete v2.8 analysis, Data, Drive, RAW, GPX, report, and export workflows in Advanced mode.
- [x] Let the owner select the XPENG model and usable-battery version, with a custom fallback.
- [x] Store the selected vehicle profile in `.xpeng`, remembered history, and Drive backups.
- [x] Add an exportable battery-condition PDF with confidence, evidence, reference capacity, and clear non-BMS disclaimers.
- [ ] Validate the battery estimate across more models, climates, and long owner histories before production.
- [ ] Apply the same workspace hierarchy to Charging, Battery, Driving, Tyres, Activity, Reports, and Data after the Journey reference is owner-approved.
- [ ] Complete desktop and mobile owner testing of both modes before promoting version 3.

### Phase 23: Driver Cockpit foundation (Beta)

- [x] Establish the selected Driver Cockpit visual system on the Beta channel.
- [x] Reduce primary navigation to Home, Driving, Energy, Vehicle, and Reports.
- [x] Rebuild Home with period KPIs, performance, vehicle pulse, and recent activity.
- [x] Preserve all Data, Drive, RAW, GPX, `.xpeng`, report, and export workflows.
- [ ] Validate the redesign with large histories on desktop and mobile.
- [ ] Refine each specialist dashboard after owner feedback before any production release.

## Status after v2.8.0

The production browser application includes phases 1–21 and the completed CSV
portion of phase 22. This covers practical intelligence, ownership tools,
route and vehicle analysis, the usability consolidation, consolidated raw-data
CSV packages, and processed journey and charging CSV exports.

The combined release was owner-validated on 4 November 2026. Automated browser
and Python tests, the production build, public-tree audit, dependency audit,
GitHub Actions, and production deployment are part of the release checklist.
Password-protected `.xpeng` export and restore remain the next phase 22 task;
they are not required to open existing histories.

Phases 7 and 10 remain open only for compatibility, performance, and map-format
improvements. They are not blockers for the current public product.

## Next implementation order

### Decision checkpoint — after v2.8.0

**Status: no major implementation is active. Collect owner feedback and review
the XPENG API response before committing to another large phase.**

The stable browser application already covers the main import, history,
charging, journey, battery, GPS, reporting, ownership, backup, and data-export
workflows. Future work should now be justified by a clear user problem rather
than by adding features for their own sake.

1. **Official XPENG data automation — awaiting XPENG.** Reassess only after
   XPENG confirms whether a public community application can receive suitable
   API credentials and how each vehicle owner would authorise access. Never
   expose a shared secret in the browser or weaken the local-first model.
2. **Password-protected `.xpeng` — validate demand first.** The design remains
   viable, but adds password recovery, compatibility, Drive, and support
   complexity. Proceed only if owners want encrypted portable histories rather
   than relying on their device or Drive security.
3. **Native desktop applications — deferred.** Revisit Windows, macOS, and
   Linux packaging only if owners repeatedly ask for automatic local reopening,
   offline use, or a browser-independent installation.
4. **Optional extensions — low priority.** PWA installation, demonstration
   history, multiple vehicles, and offline maps remain research items rather
   than scheduled releases.

Normal maintenance continues: compatibility with new XPENG exports, confirmed
bug fixes, performance, security, accessibility, and small requested metrics.

### Released — v2.8.0 consolidation

**Status: owner-validated and promoted to production.**

1. Release phases 18–21 as a single reviewed production update.
2. Release the consolidated and processed CSV portion of phase 22.
3. Preserve backward compatibility with existing `.xpeng` histories.
4. Keep the password-encrypted history work isolated as the next task.

### Completed — Ownership, expenses, and useful labels

**Status: implemented, owner-validated, and released in v2.4.0.**

This is the recommended next product phase because it improves everyday use,
company-car reporting, search, and PDFs without requiring additional vehicle
signals or location data.

1. Add journey labels: personal, business, commute, and custom.
2. Add charging categories: home, work, public, and custom.
3. Add reusable electricity tariffs, beginning with a simple flat rate.
4. Calculate estimated cost per charge, month, distance unit, and category.
5. Add label/category filters to journeys, charging, search, Insights, monthly
   summaries, and reports.
6. Preserve labels, categories, and tariff definitions in `.xpeng`, remembered
   history, and Google Drive restore.
7. Add business/personal distance and estimated-cost summaries to PDF and CSV.

### Completed — Report and My Charts integration

**Status: implemented, owner-validated, and released in v2.4.0.**

1. Let users select saved My Charts for inclusion in a PDF report.
2. Add a report preview and reliable page breaks for selected charts.
3. Allow selected monthly summaries and Lifetime Highlights in reports.
4. Add a compact CSV summary for labelled journeys and categorized charges.

### Completed — Phase 18: practical intelligence

**Status: implemented, owner-validated, and released in v2.8.0.**

1. Add a data-protection centre that combines telemetry freshness, XPENG's
   rolling recovery window, portable-history state, Drive freshness, RAW-source
   coverage, and known telemetry gaps.
2. Add a Charging Lab for side-by-side AC or DC sessions, SOC-normalised power
   curves, observed 10–80 and 20–80 times, taper estimation, peak power, and
   temperature change.
3. Add a parked-energy investigator for long stops, typical overnight loss,
   start-time patterns, unusually high observations, and support-friendly
   evidence without presenting a mechanical diagnosis.
4. Add an A/B comparison workspace for two arbitrary periods, covering
   distance, journeys, driving time, consumption, regeneration, charging,
   efficiency, parked loss, and aligned daily charts.

### Completed — Phase 19: smart ownership and costs

**Status: implemented, owner-validated, and released in v2.8.0.**

1. Add optional origin, destination, purpose, and comments to journeys.
2. Suggest repeated places and labels locally from GPS, odometer continuity,
   distance, time, and previously confirmed journeys.
3. Add time-of-use and location-specific tariffs, free sessions, and manual
   public-charging costs.
4. Add maintenance, tyre, inspection, insurance, and odometer reminders.

### Completed — Phase 20: route and vehicle intelligence

**Status: implemented, owner-validated, and released in v2.8.0.**

1. Colour matched GPS routes by speed, power, regeneration, or consumption.
2. Use GPX elevation where available and synchronise route segments with the
   existing chart cursor.
3. Improve battery-estimate confidence, tyre trend observations, and optional
   front/rear motor or AWD views only when those signals are genuinely present.

### Completed — Phase 21: usability and release consolidation

**Status: implemented, owner-validated, and released in v2.8.0.**

1. Simplify the navigation around common owner tasks while retaining advanced
   tools in expandable groups.
2. Refine spacing, typography, card hierarchy, responsive controls, and the
   landing-page import flow without replacing the established identity.
3. Keep essential dashboard metrics visible while making secondary technical
   sections collapsible and long tables independently scrollable.
4. Keep the journey map visible beside a bounded telemetry-chart column on
   larger screens, while preserving a clear vertical mobile layout.
5. Complete the code, performance, accessibility, and cross-browser regression
   review required for the combined release.

### Candidate — Complete Phase 22 with encrypted history

**Status: the consolidated and processed CSV exports are released in v2.8.0.
Password-protected `.xpeng` histories remain technically planned but require a
user-demand check before implementation.**

1. Add local, worker-based export of consolidated operation, energy, and status
   CSVs with a manifest and checksums.
2. Preserve recognised columns where safe and report empty, unsafe, or unknown
   source columns that could not be retained by the production importer.
3. Prototype an optional password-encrypted `.xpeng` container without changing
   existing histories or the normal Google Drive workflow.
4. Validate large-history memory use, corruption detection, wrong passwords,
   and cross-browser round trips before presenting encryption as stable.

### If requested — Password-protected `.xpeng`

1. Design a versioned authenticated-encryption wrapper around the current
   `.xpeng` payload using Web Crypto.
2. Add local export and restore without storing the password or derived key.
3. Validate wrong passwords, altered files, large histories, and Firefox,
   Chromium, and Edge round trips before considering publication.
4. Keep existing unencrypted histories and the normal Drive workflow fully
   compatible.

### Deferred — Phase 23: native local and offline applications

1. Select the packaging approach shared by Windows, macOS, and Linux.
2. Reuse the current interface, analytics engine, reports, and `.xpeng` format.
3. Reopen the selected local history automatically and keep vehicle analysis
   usable without an application backend or internet connection.
4. Define signing, updates, permissions, and reproducible release artefacts for
   each platform before publishing installers.

### Later — optional product extensions

- Add an installable offline-capable PWA and a synthetic demonstration history.
- Investigate isolated multi-vehicle histories only if owners request them.
- Continue research into legally compatible offline maps for native packages.

### Completed — GPS and map refinements

**Status: implemented, owner-validated, and released in v2.4.0.**

1. Add validated CSV GPS import for loggers that cannot export GPX. **Done
   locally**, including direct files and ZIPs containing recognised GPS CSVs.
2. Add a clearly labelled software estimate of urban/road/motorway context
   from matched route speeds while keeping GPS optional. A future road-class
   implementation must use a suitable routing dataset rather than the public
   OpenStreetMap tile service. **Done locally for the speed-based estimate.**
3. Improve diagnostics for clock drift, sparse recordings, and partial matches.
   **Done locally**, with journey-level warnings and aggregate counts in Data.
4. Research a legally compatible offline basemap for a future desktop app;
   never bulk-download the standard OpenStreetMap tile service. **Research
   item retained for the native-app phase.**

## Continuous work

- Test more XPENG models, countries, software versions, and time zones.
- Monitor import speed, memory use, long histories, and mobile behaviour in
  Firefox, Chrome, and Edge.
- Keep detailed records lazily loaded and long-running progress responsive.
- Review privacy, security, accessibility, dependencies, and bilingual text
  before every public release.
- Treat gaps, battery values, driving context, costs, anomalies, and performance
  records as observations rather than official vehicle claims.

## Historical phase detail

### Original completed foundation

### Phase 1 — Public-project foundation

Create an isolated, sanitised repository without copying private history or
real vehicle data.

### Phase 2 — Bilingual local-first interface

Build the browser interface in European Portuguese and English, with clear
privacy messaging and no application server.

### Phase 3 — Import and portable history

Process XPENG Data Act ZIP exports locally, deduplicate records, add more data
to the active session, and export or restore a versioned portable history.

### Phase 4 — Detailed analytics

Deliver overview, journeys, charging, battery observations, activity, quality,
and data-management views at the level of detail established by the private
reference project, using only information available in XPENG exports.

### Phase 5 — Public-release preparation

Add privacy and security documentation, synthetic automated tests, public-tree
auditing, GitHub Actions, GitHub Pages deployment, and a privacy-safe issue
form.

### Phase 6 — v1.0.0 release validation

Validate the deployed application in Firefox, Chrome, and Edge; complete a
real 30-day import; verify populated battery charts; export and restore a
JSON.GZ history; and publish the first stable release.

### Original implementation phases

### Phase 7 — User acceptance and operational improvements

This phase is intentionally driven by real use after v1.0.0.

Phase 7 cycles through v1.5.0 delivered custom date ranges, expanded charging,
battery, parked-use, driving, tyres, and activity views, the smaller streaming
`.xpeng` v3 history format, fast progressive multi-ZIP imports, synchronized
journey and charging charts, Metric/Imperial and bar/psi controls, detailed
signal availability, and richer local PDF usage and cost reports. Phase 7
remains open for real-world feedback and incremental operational improvements.

- Test imports from different XPENG export periods and models.
- Compare representative totals with the source export and the private
  reference dashboard.
- Record browser version, import size, duration, and the exact failing step.
- Report reproducible bugs through GitHub Issues without attaching vehicle
  exports, histories, VINs, locations, or screenshots containing personal data.
- Improve long-running progress messages so expensive steps never look frozen.
- Collect feedback on the local PDF report from company-car and expense-report
  workflows.
- Triage compatibility, accessibility, memory use, and performance issues.
- Keep dependencies and browser runtimes current through reviewed patch or
  minor releases.
- Promote fixes only after automated tests and a clean public-tree audit pass.

Phase 7 has no fixed end date. It is the operating cycle for testing, feedback,
maintenance, and incremental releases.

Version 2.3 adds manageable Quality and Insights observations, richer monthly
summary charts, charging-history filters, average consumption by estimated
driving context, and exportable Lifetime Highlights.

### Phase 8 — Opt-in persistent local history

Allow returning users to keep a working history on the same device without
having to select the portable file on every visit.

**Status: implemented, owner-validated, and publicly released.** It supports
one remembered history per browser profile, including the configurable
reminder and explicit local-history deletion.

- Add a disabled-by-default `Remember this history on this device` option.
- Store the processed history in browser-local storage, with no account or
  application server.
- Request persistent browser storage when supported and clearly explain that
  browser data can still be removed by the user, browser, or operating system.
- Restore the most recent local history automatically after explicit consent.
- Add new XPENG ZIP exports to the remembered history using the existing
  deduplication rules.
- Show the date of the most recent imported export and, if the user enables it,
  provide an on-device reminder after 7, 15, 25, or 30 days to request and add
  a new XPENG export. Show the next reminder date. This is a local reminder
  only: the project will not sign in to, scrape, or automate downloads from the
  user's XPENG account without an official supported API.
- Keep `.xpeng` export and import as the recommended portable backup.
- Provide an obvious action to inspect storage use and permanently erase all
  locally remembered vehicle data.
- Keep one remembered vehicle history per browser profile in this phase. A
  multi-vehicle library can be reconsidered later if users request it.

### Phase 9 — Long-term ownership and expense workflows

Build on persistent history with tools that become more useful over several
months.

The monthly trends and telemetry-block driving-context estimates are implemented
and owner-validated for v2.1. Manual journey and charging labels, tariff
profiles, and export summaries remain for a later Phase 9 iteration.

- Add monthly trends for consumption, range, estimated capacity, relative SOH,
  parked use, charging, and tyre pressure.
- Estimate driving context at telemetry-segment level using speed distribution,
  sustained speed, stops, acceleration, and braking. Present distance, time,
  energy used, regenerated energy, and average consumption for urban, road,
  and motorway-style driving.
- Label every driving-context result as a software estimate rather than a
  detected road type, include a confidence indicator, and avoid claiming that
  the vehicle or XPENG supplied the classification.
- When optional GPS route matching is available, investigate using matched
  OpenStreetMap road information to refine the estimated categories without
  making location data mandatory.
- Allow journeys to be labelled as personal or business and included in
  monthly PDF or CSV summaries.
- Allow charging sessions to be categorised manually as home, work, or public
  without requiring location data.
- Support optional electricity tariffs and clearer cost summaries while
  continuing to label costs as estimates rather than invoices or fiscal
  documents.

### Phase 10 — Optional GPS route matching and journey maps

Research and prototype local import of GPS logger files so recorded positions
can be matched to XPENG journeys by timestamp. Location import remains
optional, but once accepted by the user the matched tracks become part of the
portable `.xpeng` history so the complete archive can be restored from one
file.

**Status: implemented and owner-validated for v2.1.** It supports a unified
later-data importer for XPENG ZIPs, GPX and GPX-in-ZIP,
BasicAirData and Open GPX Tracker files, fully automatic trip-level timestamp
matching, duplicate selection, all-day recording segmentation, optional
route-end trimming, OpenStreetMap journey maps, chart-to-map position
synchronisation, PDF route traces, and `.xpeng` v4 persistence. CSV GPS import
and a separately licensed offline basemap remain research items for later
Phase 10 iterations.

- Start with open interchange formats such as GPX and CSV rather than locking
  the project to one GPS logger application.
- Use [BasicAirData GPS Logger for Android](https://play.google.com/store/apps/details?id=eu.basicairdata.graziano.gpslogger)
  and [Open GPX Tracker for iPhone](https://apps.apple.com/app/open-gpx-tracker/id984503772)
  as the first compatibility references while continuing to accept files from
  other applications that follow the supported GPX or CSV formats. Prioritise
  GPX from BasicAirData because it contains UTC timestamps, coordinates,
  altitude, speed, and fix information needed for journey matching.
- Match GPS tracks to individual XPENG trip start and end times, retain a
  visible confidence score, and resolve overlapping recordings automatically
  without asking the user to manage files or assignments.
- Show the matched route in journey details and keep the original XPENG
  telemetry as the source for vehicle metrics.
- Extend the versioned `.xpeng` format with compressed GPS track blocks,
  timestamps, matching metadata, and integrity checks. Histories containing
  location data remain local, portable, compressed, and unencrypted.
- Make route trimming an optional import setting. The user can choose to omit
  the first and last part of every matched trip slice before it is written to
  the `.xpeng` history; no trimming is applied by default.
- Use OpenStreetMap as the initial basemap, preserve the required attribution,
  and document that requesting online map tiles reveals the viewed map area to
  the tile provider even though the application does not upload the imported
  GPS file.
- Add an explicit PDF option to include or exclude journey maps. Maps are only
  rendered into the report when the user enables the option.
- Keep all parsing, matching, coordinate storage, route calculations, and PDF
  composition on the user's device. XPENG Analytics does not retain a copy of
  the GPS file or `.xpeng` history.
- Investigate packaged OpenStreetMap-derived vector data or a provider that
  explicitly permits offline use for the desktop application. The standard
  OpenStreetMap tile service must not be bulk-downloaded for offline packs.

### Phase 11 — Personal chart studio

**Status: implemented, owner-validated, and publicly released.**
The core builder, live preview, saved-chart management, responsive layout,
allow-list validation, unit conversion, and `.xpeng` v5 round trip are ready.
Selection of saved charts for PDF reports remains an optional v2.1 finishing
task rather than a blocker for the validated chart studio.

Add a dedicated **My charts** section where users can build, name, save, and
reopen their own visualisations from the data already processed locally. The
feature must guide normal users through valid choices without exposing raw
implementation details or allowing an invalid chart to break the dashboard.

- Offer clear data groups such as journey telemetry, trips, charging sessions,
  daily totals, monthly trends, battery observations, tyre pressure, and
  parked-use intervals. Only expose fields that exist in the current history.
- Let the user select the horizontal axis, one or more vertical-axis metrics,
  an aggregation when required, filters, date period, units, and a chart type.
- Start with line, area, bar, scatter, and histogram charts. Only show chart
  types that are meaningful for the selected fields and explain incompatible
  combinations in plain language.
- Provide an immediate preview, sensible automatic labels and units, and the
  option to set a custom title and short description.
- Allow saved charts to be reordered, edited, duplicated, or deleted. A saved
  definition should continue to work when newer XPENG exports are added and
  should clearly identify metrics that are no longer available.
- Store only the compact chart definitions, not duplicated telemetry or
  rendered images. Extend the versioned `.xpeng` manifest so custom charts are
  restored on another device together with the existing history.
- Validate imported chart definitions against an allow-list of datasets,
  fields, aggregations, chart types, series counts, and text-length limits.
  Ignore unsupported definitions safely instead of executing arbitrary code.
- Respect Metric/Imperial and bar/psi preferences at render time so one saved
  chart remains portable between unit settings.
- Keep chart calculation and rendering entirely in the browser, with no
  accounts, uploads, tracking, or server-side storage.
- Add optional selection of saved charts for PDF reports only after the core
  builder, persistence, responsive layout, and accessibility have been
  validated.
- Test chart creation and `.xpeng` round trips with synthetic data, missing
  signals, large histories, mobile layouts, Firefox, Chrome, and Edge.

### Phase 12 — Interactive journey replay

Create an optional local replay mode that reconstructs a selected journey from
the timestamped telemetry already present in the XPENG export. The experience
must be presented as a visual reconstruction, not as an official XPENG vehicle
simulation or a safety-accurate digital twin.

**Status: implemented, owner-validated, and publicly released.** It
includes a three-month activity calendar, journey selection, telemetry
playback and seeking, 1x/2x/3x/5x/10x speed, a generic animated vehicle,
responsive analytical HUD, synchronized charts, compressed data gaps, and a
timestamp-synchronised GPX map.

- Let the user open a journey and select **Replay journey** without changing
  the underlying analytics or imported data.
- Start with a lightweight, original generic vehicle visual that does not copy
  an XPENG model, logo, interior, or proprietary interface. Evaluate a richer
  3D version only after the responsive 2D or 2.5D prototype performs well on
  desktop and mobile browsers.
- Synchronise the vehicle state with the original timestamps: speed,
  acceleration, braking, accelerator input, steering direction, gear, doors,
  windows, boot, charging state, and other available signals. Hide or clearly
  mark controls for signals that are absent from a particular export.
- Animate doors, windows, and the boot when their observed state changes, and
  use simple motion, lighting, or gauges to communicate acceleration, braking,
  regeneration, speed, and vehicle direction without claiming a physically
  exact simulation.
- Add play, pause, restart, timeline scrubbing, elapsed and recorded time, and
  1x, 2x, 3x, 5x, and 10x playback speeds. Compress long telemetry gaps rather than
  leaving the replay apparently frozen, while showing when a gap was skipped.
- When a matched GPX route exists, synchronise the map marker with the replay
  using the same timestamp-to-position logic introduced for journey charts in
  Phase 10. Retain the visible OpenStreetMap privacy notice.
- Allow the replay to continue without GPS; vehicle telemetry remains the
  authoritative source for the animation and GPS is only used for map
  position.
- Provide an accessible reduced-motion mode and a compact fallback for mobile,
  low-memory devices, browsers without the required graphics capability, and
  users who do not want 3D animation.
- Keep decoding, timeline generation, replay, and GPX synchronisation entirely
  on the user's device. Do not add accounts, telemetry uploads, or a server.
- Add synthetic replay fixtures and automated tests for timing, seeking,
  playback speed, gaps, missing signals, event ordering, and GPX marker
  synchronisation before testing with private real exports.

### Phase 13 — Visual and navigation consolidation

Refresh the information architecture before the v2.1 release so the growing
feature set remains calm and easy to navigate rather than accumulating more
permanent controls in the left sidebar.

**Status: implemented, owner-validated, and publicly released.** The desktop
navigation is grouped into driving, vehicle, tools, and data areas; the mobile
icon strip has been replaced by a labelled section selector; data import stays
one click away; and theme, language, measurement, and tyre-pressure preferences
now share one accessible settings panel.

- Reduce the permanent width and visual weight of the desktop sidebar while
  retaining clear labels and keyboard-accessible navigation.
- Group related destinations into a small number of understandable areas,
  such as driving, vehicle, tools, and data, without hiding important actions.
- Move secondary preferences such as language, theme, measurement system, and
  tyre-pressure units into one compact settings surface.
- Preserve quick access to data import, Ko-fi, version information, privacy
  state, and issue reporting without letting them compete with analytics.
- Revisit top bars, filters, cards, spacing, and responsive navigation so the
  dashboard feels less dense on laptop and mobile screens.
- Keep the existing visual identity, bilingual wording, light-first theme,
  accessibility, and current analytical behaviour.
- Validate the revised hierarchy at desktop, tablet, and mobile widths before
  including it in the v2.1 release candidate.

### Phase 14 — First-use tutorial and guided onboarding

Add an optional guided introduction after the v2.1 navigation and visual
structure has been finalised. The tutorial should help a first-time user
understand the application without interrupting returning users or collecting
any usage information.

**Status: implemented, owner-validated, publicly released, and refreshed for
v2.3.0.** The guide
is split between the first import screen and the populated dashboard, opens
automatically only for a new user, can be skipped permanently, and can be
restarted from the landing page or Settings. It is bilingual, responsive,
keyboard-accessible, reduced-motion aware, and stores only its local
completion state.

- Offer the tutorial on the first visit and provide clear **Start tutorial**
  and **Skip** actions.
- Explain how to request the XPENG Data Act export, import the first ZIP, and
  understand that all processing happens locally.
- Introduce the main navigation areas and point out where to find journeys,
  charging, battery, tyres, reports, My Charts, replay, and data management.
- Explain how to add later XPENG ZIPs and optional GPX files after the first
  vehicle import.
- Explain the `.xpeng` portable history, local remembered history, privacy
  implications, and the importance of keeping a backup.
- Use short contextual callouts anchored to the real interface instead of a
  long modal or separate manual.
- Let users move forwards and backwards, close the tutorial at any time, and
  restart it later from Help or Settings.
- Remember only the local completion or dismissal preference; do not add
  accounts, analytics, tracking, or a server.
- Provide the complete tutorial in English and European Portuguese, with
  keyboard navigation, visible focus, screen-reader labels, reduced motion,
  and responsive layouts.
- Validate the tour with an empty first-use state and with an existing history
  on desktop and mobile before including it in a release.

### Phase 15 — Optional personal cloud backup

Allow the user to store the portable history in an account they control while
preserving local processing and avoiding an XPENG Analytics backend.

- Use official Google Identity Services and the limited `drive.file` scope.
- Create one visible XPENG Analytics folder and one replaceable `.xpeng`
  backup, with explicit save, restore, disconnect, and session auto-update.
- Keep access tokens in memory and never request a Google password, persist a
  refresh token, or add a client secret to the static site.
- Restore the same history on another computer through the normal validated
  importer.
- Document that the backup is unencrypted and that Google receives it only
  when this optional feature is enabled.
- Validate cancellation, expired authorisation, missing files, quota errors,
  large resumable uploads, and cross-device restore before release.

**Status: implemented, owner-validated with multiple Google accounts, and
publicly released.** The resilience improvements listed below were subsequently
completed through versions 2.2 and 2.3 unless explicitly described as research:

- Automatically refresh the user's Drive backup after a successful XPENG ZIP,
  GPX, or portable-history import when automatic backup is explicitly enabled.
- Show the Google account in use, the last successful backup time, file size,
  and the complete data-coverage period included in the backup.
- Detect likely gaps between imported XPENG periods and warn that data outside
  XPENG's available export window may no longer be recoverable. Treat this as a
  coverage warning, not proof that vehicle data is missing.
- Keep a small, clearly labelled recovery history, initially limited to the
  latest three successful backups, so an accidental or corrupted replacement
  does not immediately remove the last usable copy.
- Make restoration transparent: show each available backup's creation date,
  coverage, size, and history-format version before the user opens it.
- Investigate optional calendar-month `.xpeng` archives for long histories,
  while retaining one current consolidated backup as the simplest default.
- Preserve original XPENG ZIP source files in the user's Drive as an optional,
  separate archive after the core Phase 17 backup-resilience work has been
  validated. This must remain separate from the processed history, explain its
  additional storage and privacy cost, and never be enabled silently.
- Keep Drive support optional and limited to files created by XPENG Analytics;
  do not request access to the rest of the user's Drive or introduce an
  XPENG Analytics storage backend.

### Phase 16 — Insights and history (v2.2)

Turn a growing multi-month history into useful, understandable observations
without presenting software estimates as official vehicle diagnoses. This
phase combines the selected roadmap ideas: anomaly detection, a coverage
calendar, battery-health history, seasonal comparisons, monthly summaries,
shareable cards, and global search.

**Current status:** complete, owner-validated, and publicly released. The
data-coverage calendar, battery-health confidence view, personal-baseline
anomaly detection, automatic monthly summary, seasonal comparison, global
search, and privacy-safe shareable cards have passed local automated testing
and production build. Version 2.3 added dismissible observations and charts to
the automatic monthly summary.

Recommended implementation order:

1. Data-coverage calendar.
2. Battery-health history and confidence.
3. Personal-baseline anomaly detection.
4. Automatic monthly summary.
5. Seasonal comparison.
6. Global search.
7. Privacy-safe shareable cards.

- Add a calendar that shows which days contain journeys, charging, parked
  telemetry, tyre observations, and matched GPS, and makes gaps or partial
  coverage visible without implying that the vehicle was necessarily inactive.
- Add battery-history trends for estimated capacity, relative SOH, charging
  efficiency, temperature, and usable range. Always show the eligible sample
  count, observation period, confidence or data-sufficiency state, and the fact
  that these are software estimates rather than BMS health readings.
- Detect unusual consumption, parked loss, charging efficiency, battery
  temperature, tyre pressure, and journey behaviour primarily against the same
  vehicle's own historical baseline. Explain the comparison and never label an
  observation as a fault or diagnosis.
- Generate a concise monthly summary covering distance, journeys, consumption,
  charging, regeneration, costs when configured, parked use, battery estimates,
  GPS coverage, and notable changes from the preceding comparable period.
- Compare seasons or comparable multi-month periods while accounting for
  distance, temperature availability, driving context, and sample size. Show an
  explicit insufficient-data state instead of forcing a conclusion.
- Add global search across journeys, charging sessions, dates, labels, saved
  charts, reports, and relevant settings, with keyboard access and no external
  indexing or uploaded search data.
- Allow selected insights to be exported as polished image cards. Default cards
  must omit coordinates, route shapes, filenames, exact timestamps, identifiers,
  and other sensitive details unless the user deliberately includes them.
- Create one dedicated **Insights** area for anomaly observations, battery
  history, monthly summaries, and seasonal comparisons. Keep the coverage
  calendar close to Data or Quality, and make cards exportable from the insight
  that generated them.
- Store only compact preferences and generated definitions in `.xpeng`; derive
  observations again from the underlying history so newer imports automatically
  update the results.
- Validate all calculations with synthetic histories containing sparse months,
  missing signals, outliers, different climates, short ownership periods, and
  multiple unit systems before presenting them to users.

### Phase 17 — Backup resilience and long-term data protection

Strengthen the optional Google Drive workflow before the next combined public
release. Keep one current consolidated `.xpeng` backup as the simple default,
while making automatic updates, coverage, and restoration easier to understand.

**Current status:** implemented, owner-validated, and publicly released. The
current backup carries coverage and format metadata;
the app shows the connected account, keeps only the latest processed backup,
allows an explicit restore choice, warns about likely import-period gaps, and
retries interrupted resumable uploads. Separate, disabled-by-default archiving
of original XPENG ZIPs and GPX sources is also implemented with
hash-based deduplication, download, and deletion controls. Long-history storage
uses calendar-month shards: compact summaries remain loaded and record details
are restored only when requested. A local v8 update now detects an older Drive
backup, asks permission to rebuild it from the retained RAW sources, preserves
personal metadata and GPS, and replaces the Drive copy only after a successful
refresh. Continued multi-year and cross-browser testing remains part of normal
maintenance.

- Automatically update the Drive backup after a successful XPENG ZIP, GPX, or
  portable-history import only when the user has explicitly enabled automatic
  backup and the current Google session is authorised.
- Show the Google account in use, last successful backup time, file size,
  history-format version, and complete telemetry-coverage period.
- Detect likely gaps between imported XPENG periods and present them as
  coverage warnings, never as proof that the vehicle was inactive or that data
  is missing from the car.
- Keep only the latest processed `.xpeng` backup to minimise Drive use and
  remove older app-created recovery copies after a successful save.
- Let the user inspect creation date, coverage, size, and format version before
  restoring a backup.
- When the Drive history format is older than the current calculation format,
  offer an explicit RAW refresh. Rebuild the analytics from the retained source
  ZIPs, preserve labels, tariffs, manual groups, charts, and GPS, then upload
  the replacement only after the refresh succeeds. **Implemented,
  owner-validated, and released in `.xpeng` v8 with v2.4.0.**
- Show real upload progress for large resumable history and RAW-file backups,
  together with a persistent warning not to close or refresh the tab.
- Handle cancellation, expired authorisation, quota failures, interrupted
  resumable uploads, missing files, and cross-device restoration with clear
  recoverable states.
- Keep one portable `.xpeng` file while internally indexing independently
  compressed calendar-month shards, so long histories do not require all raw
  telemetry to remain in RAM.
- Add a separate, disabled-by-default **Archive original XPENG exports** option.
  It must never be implied by enabling the normal `.xpeng` backup.
- Upload each selected XPENG ZIP byte for byte to a visible
  `XPENG Analytics/Raw Files` folder. Do not consolidate or rewrite source ZIPs:
  every retained file stays exactly as XPENG supplied it, while `.xpeng`
  remains the compact working history used by the app.
- Calculate a SHA-256 digest locally and use it to skip an original ZIP that is
  already archived. Preserve the original filename and record only the minimum
  app metadata needed to show size, upload date, digest, and known coverage.
- Explain before opt-in that original exports may contain the VIN, complete raw
  telemetry, and other personal vehicle data; that the files are not encrypted
  by XPENG Analytics; and that they consume the user's Google Drive storage.
- List retained originals with clear download and deletion controls. Keep a
  lightweight registry for every imported ZIP inside `.xpeng`; automatically
  move redundant Drive originals to trash only after a replacement uploads,
  preserving continuous coverage with a preferred one-day overlap. Always
  retain sources whose coverage cannot be verified, and never mix originals
  with the processed-history backup. **Implemented for the
  2.2.0.**
- Keep GPX source archiving behind its own opt-in because it contains precise
  location history. Store recognised `.gpx` files and GPX ZIPs unchanged in a
  separate folder, deduplicate them by importer SHA-256, and never enable it
  silently when the user enables XPENG ZIP preservation. **Implemented
  and publicly released.**
- Preserve the limited `drive.file` permission and access only files created by
  XPENG Analytics. Do not add an application storage backend.

### Phase 22 — Advanced data portability and encrypted history

Add optional power-user tools without complicating the normal ZIP-to-dashboard
workflow. The existing standalone CSV consolidator is a design reference only;
its VDB format and version 3 `.xpeng` writer will not be integrated directly.

**Implementation status:** the consolidated CSV package, manifest, checksums,
bounded month-by-month generation, processed journey/charging CSVs, and
user-facing warnings were released in `v2.8.0`. Password-protected `.xpeng`
export and restore remain a candidate only and should not be implemented until
owner demand justifies the additional compatibility and support burden.

- Add a local **Export consolidated CSVs** action in an Advanced tools area for
  users who deliberately want the recognised operation, energy, and status
  streams in a portable tabular form.
- Reuse the current production importer, signal aliases, validation, ordering,
  and deduplication rules rather than maintaining a second parser copied from
  the standalone consolidator.
- Clearly warn that consolidated CSVs can contain VIN and raw telemetry, are
  more sensitive than the normal processed `.xpeng` history, and are intended
  for personal analysis rather than routine application backup.
- Preserve newly encountered columns where safe, report conflicts and skipped
  inputs, and include a small manifest describing the export and its checksums.
- Keep the operation local and worker-based, with bounded-memory or streaming
  generation so large histories remain practical in Firefox and on lower-memory
  devices.
- Research an optional password-encrypted `.xpeng` container using versioned,
  authenticated Web Crypto primitives. Encrypt the current `.xpeng` payload
  itself instead of introducing the separate VDB format.
- Support validation and local restoration of the encrypted container, explain
  that a forgotten password cannot be recovered, and never send or store the
  password, derived key, or plaintext history remotely.
- Treat encrypted Google Drive backup as a later explicit choice. Do not change
  or invalidate existing unencrypted `.xpeng` files or Drive backups.
- Validate round trips, corruption detection, wrong-password handling, large
  histories, and cross-browser compatibility before exposing encryption as a
  stable feature.

### Phase 23 — Native local and offline applications

Package the existing interface as lightweight native desktop applications for
Windows, macOS, and Linux while keeping the browser version available.

**Decision status:** deferred after v2.8.0. Reassess only if the browser and
optional Drive workflow prove insufficient for a meaningful group of owners.

- Reuse the current frontend, import worker, metrics, reports, and `.xpeng`
  format instead of creating a second analytics implementation.
- Store the selected history directly on the user's computer and reopen it on
  launch.
- Publish native installers or packages for Windows, macOS, and Linux from the
  same shared codebase and analytics engine.
- Follow each platform's signing, packaging, permissions, and update
  conventions so installation and local file access remain understandable.
- Run without an application backend and without requiring an internet
  connection for vehicle analysis.
- Keep updates optional and publish reproducible, signed release artefacts.

## Pre-release testing

Maintain a separate private staging repository for changes that require
hands-on validation before they reach the public project.

- Mirror only the application source and sanitised test fixtures; never commit
  real XPENG ZIPs, `.xpeng` histories, GPX tracks, VINs, or location data.
- Run the same automated tests, production build, and public-tree audit used by
  the public repository.
- Let the owner validate new imports, metrics, GPS matching, maps, and reports
  before promoting the reviewed commit to the public repository.
- Keep the public repository as the authoritative release history and avoid
  allowing staging-only code to diverge into a separate implementation.
- Treat any hosted staging URL as public unless its access control has been
  explicitly verified; a private GitHub repository does not automatically make
  a GitHub Pages site private.
