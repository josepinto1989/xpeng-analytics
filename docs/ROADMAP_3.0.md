# XPENG Analytics 3.0 roadmap

The staging channel hosts 3.0 candidates. The existing [roadmap](ROADMAP.md)
continues to track the earlier releases, compatibility work and commitments.
Promotion to production requires explicit owner approval.

## Product design candidate

Beta 20 applies the approved Personal Intelligence approach to Simple,
Professional Analytics to Advanced, and shared automotive identity through
dated vehicle readings. See the [design system](DESIGN_SYSTEM.md), [implementation
progress](design/PROGRESS.md) and [preservation matrix](design/FEATURE_PRESERVATION_MATRIX.md).
The matrix records which workflows have browser evidence and where manual
acceptance or additional coverage is needed.

Beta 21 follows the design candidate with newer vehicle readings and higher
light-theme control contrast. Beta 22 improves keyboard and touch search and
extends the portable history test through editing, export and restore. Start
with the [staging acceptance checklist](design/CANDIDATE_VALIDATION.md).

Beta 23 addresses owner feedback on chart coverage, vehicle settings, battery
reference, charging and dashboard dialogs. The design lab contains separate
energy flow and monthly story experiments awaiting feedback.

## 3.1 backlog

The [visual audit backlog](design/BACKLOG_3.1.md) keeps the eleven P2 items
and one optional P3 item separate from the four P1 corrections in 3.0 RC2.
Each item retains its original evidence, proposed change, expected benefit,
effort and regression risk.

Keep the following ideas for future review under the 3.1 roadmap. They stay
outside the 3.0 feature freeze and have no scheduled release date.

- Your Year in Motion and Story of the Day.
- Monthly and annual stories.
- Optional energy flow visualisations.
- Further mobile usability and accessibility improvements.

## A. Simple and Advanced

Beta 10 incorporated feedback on compact charts, parked battery use,
Settings, and the My Car import layout. The owner validated this candidate.

Build a question-led, mobile-first Simple experience in Portuguese and English
with light and dark themes. Keep the existing Advanced workspace, original
import engine, versioned history, and local and Drive backup flows. Both modes
use the same snapshot and calculations. Preserve the selected date range,
compatible filters and records across the mode switch. Use the
[validation checklist](PHASE_A_VALIDATION.md) before considering promotion.

## B. Personal Charging Curve

Beta 11 implements separate curves, observed-peak groups and starting battery
temperature filters. Compact per-session summaries update with new imports.
Short gaps are marked as interpolated. Manufacturer and charger reference
curves remain a follow-up when compatible data is available.

Extend Charging Lab with separate AC and DC curves. Group by available or
observed power and filter by temperature. Show mean, median, P10/P90, session
count per battery percentage band and confidence from 0 to 100%. Update the
curve after imports. Model-specific references may fill gaps and should be
identified as such. Distinguish measured, interpolated and estimated points.
Observed peaks alone cannot identify a charger's nominal power.

## C. Smart Charging Calculator

Beta 12 adds the calculator to the personal charging curve. A partial interval
shows its covered sections. The 0–10% result includes the observed median and
session count when complete readings exist in the selection.
Beta 13 adds a manual constant-power scenario with adjustable efficiency.

Use the personal curves with start and target battery percentages, charger
power, charge type and temperature. Estimate duration and its likely interval,
battery and grid energy, losses, average power, cost and range recovered.

## D. Personal Consumption Curve

Beta 14 adds a personal curve for steady-speed sections with energy coverage,
driving context, battery temperature and GPX gradient filters. Each band shows
distance, trips, coverage and confidence. The selected vehicle profile is
shown for context. Historical tyre and payload configurations remain in phase J.

## E. Export and routing integration

Beta 15 exports filtered consumption and charging curves locally as CSV, JSON,
SVG and PNG. CSV and JSON use metric units. The JSON includes the filters.

Beta 16 adds DC simulation JSON and band CSV, and Beta 17 extends both to AC.
The JSON includes the current
calculator inputs and outputs. Provider fragments use typical observed input
power as a proxy for the vehicle limit and require contiguous observed 0–100%
coverage. HERE uses kWh/kW support points and its own efficiency assumptions.
TomTom uses a piecewise-constant `chargingParameters.batteryCurve`. Pricing
is carried by the generic scenario and the calculator.

- [ABRP](https://abrp.featurebase.app/en/help/articles/3305478-reference-consumption) uses a manually entered reference consumption at 110 km/h. The app supplies an approximate value from qualifying flat samples around that speed.
- [HERE Routing API v8](https://docs.here.com/routing/docs/routing-v8-calculate-consumption-section) uses `ev[freeFlowSpeedTable]` pairs in km/h and kWh/km.
- [TomTom Long Distance EV Routing API](https://docs.tomtom.com/long-distance-ev-routing-api/documentation/tomtom-maps/long-distance-ev-routing) uses `constantSpeedConsumptionInkWhPerHundredkm` pairs. The app omits the parameter when the observed points fail the documented range and extrapolation constraints.

HERE and TomTom values are API parameters. A complete routing request still
needs its route, credentials and any other required provider inputs. The app
does not transmit data to the planners or extrapolate missing reference values.

## F. Personal Range Simulator

Beta 18 estimates range for a starting charge and arrival reserve using usable
capacity, period-average consumption or steady-speed history, and an optional
battery temperature window. Configuration effects can be entered as a manual
consumption adjustment. Configuration-specific history remains in phase J.

## G. Battery Lifetime Analytics

Beta 19 adds these observations and reconstructs exposure from older histories on demand.

Track equivalent full cycles, cumulative energy, temperature exposure, observed
time at high and low battery levels, and exposure to fast charging. Report
observed conditions and quantify coverage before interpreting estimates.

## H. Software Update Impact

Beta 19 records XOS versions and compares equal windows with driving usage,
battery temperature and GPS availability as context. Weather records are unavailable in the imported telemetry.

Record XOS versions and update dates. Compare consumption, charging,
regeneration, range, parked losses and efficiency before and after each update.
Show relevant differences in weather, routes and usage where available.

## I. Charging Optimisation

Beta 19 compares observed charge windows against the same AC/DC baseline.

Explore useful charging windows, a charging performance score, range recovered
per minute and comparisons across strategies and the vehicle's own baseline.

## J. Configurations and total cost of ownership

Beta 19 records dated configurations and costs. It reports observed consumption
by configuration period and cost per distance when charging costs are covered.

Track tyres, bike racks, trailers, roof boxes, payload and other configurations.
Extend costs to purchase, estimated depreciation, insurance, maintenance, tyres,
energy and finance. Calculate total cost per kilometre where evidence supports it.

## K. Community benchmarks

Beta 19 compares a local consumption-curve JSON against the same filtered
speed bands. [OpenEV Data](https://open-ev-data.github.io/latest/dataset/SCHEMA/)
and [FuelEconomy.gov](https://fueleconomy.gov/feg/ws/) offer vehicle and test-cycle
references. These do not provide comparable owner speed-band distributions,
so this candidate does not include them in the comparison. The reference file
remains in the open browser view.

Research local reference-profile imports and public aggregated datasets. Any
future sharing model requires explicit owner approval. A central telemetry
database is outside the scope of the project.

## Personal EV Model

The long-term goal is a local model that combines charging curves, usable
capacity, speed-dependent use, thermal behavior, efficiency, configurations and
observed history. The model stays on the owner's device.

Import, calculations and history remain local. Google Drive is optional and
owned by the user. Existing map and Drive requests are documented in
[Privacy](../PRIVACY.md). Phases A–K are available for beta validation.
