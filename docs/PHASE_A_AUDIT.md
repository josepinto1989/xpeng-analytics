# Phase A baseline audit

The baseline is staging commit `10a7e19` (3.0.0-beta.8). The working branch was
`codex/phase-18-public-beta` and matched staging's remote main. Production main
was independently checked at `c1a8d4e` (2.8.0). There were no tracked local
changes. Untracked historical images and a browser profile remain local.

| Area | Baseline finding |
|---|---|
| Processing | Vite static site with a single native Web Worker, typed columns, incremental deduplication, and monthly on-demand detail. The legacy Python runtime still reads early histories. |
| History and integrations | Version 8 portable history, optional IndexedDB storage, Drive backup and RAW archives, and GPX maps are already implemented. |
| Advanced | The staging dashboard, grouped navigation, Charging Lab, Insights, ownership, replay, reports, exports, search, charts and data tools are implemented. |
| Simple | Beta 8 provides Overview, GPS-only Journeys, Charging, Battery, Highlights and Replay. Layout is desktop-oriented and shares the dashboard shell. Vehicle profile and battery PDF are already available. |
| Gaps | An owner-oriented My Car view, question-led summaries, a visible mobile switch, and compatible cross-mode list filters were missing. Some Simple calculations repeated existing Advanced formulas. |
| Roadmap | The staging checklist still described a private repository and the changelog stopped at Beta 5. B through K are future work. |

Staging adds the Cockpit navigation and visual system, Simple mode, analytical
journey workspace, vehicle profile and estimated battery PDF on top of the
stable application. The telemetry engine, binary history and privacy boundary
are shared with the existing architecture. Analytics tracking was added and
reverted in staging history. The baseline application contains no active tracker.

Before edits, the existing web and Python suites passed and the Beta production
build completed. The workspace scan reported only files in an untracked Chrome
profile. The release tree must be audited separately without local artifacts.
The baseline npm audit reported seven advisories for the Vite development
dependency and one for the legacy Pyodide dependency on ws.

Phase A uses the existing record and history contracts, lifts compatible view
state into the shared shell, isolates the new Simple presentation and leaves
the Advanced screen components in place. Regression captures use a fixed
synthetic ZIP fixture against this baseline and the candidate.
