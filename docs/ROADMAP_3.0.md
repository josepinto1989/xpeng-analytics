# XPENG Analytics 3.0 roadmap

The staging channel hosts 3.0 candidates. The existing [roadmap](ROADMAP.md)
continues to track the earlier releases, compatibility work and commitments.
Promotion to production requires explicit owner approval.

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

Investigate local CSV, JSON, SVG and PNG exports and verify supported formats
for ABRP, HERE EV Routing and TomTom EV Routing before implementation.
Prefer manual exports created on the device.

## F. Personal Range Simulator

Estimate range for a chosen starting and ending battery level using usable
capacity, speed, historical consumption, temperature and configuration.

## G. Battery Lifetime Analytics

Track equivalent full cycles, cumulative energy, temperature exposure, observed
time at high and low battery levels, and exposure to fast charging. Report
observed conditions and quantify coverage before interpreting estimates.

## H. Software Update Impact

Record XOS versions and update dates. Compare consumption, charging,
regeneration, range, parked losses and efficiency before and after each update.
Show relevant differences in weather, routes and usage where available.

## I. Charging Optimisation

Explore useful charging windows, a charging performance score, range recovered
per minute and comparisons across strategies and the vehicle's own baseline.

## J. Configurations and total cost of ownership

Track tyres, bike racks, trailers, roof boxes, payload and other configurations.
Extend costs to purchase, estimated depreciation, insurance, maintenance, tyres,
energy and finance. Calculate total cost per kilometre where evidence supports it.

## K. Community benchmarks

Research local reference-profile imports and public aggregated datasets. Any
future sharing model requires explicit owner approval. A central telemetry
database is outside the scope of the project.

## Personal EV Model

The long-term goal is a local model that combines charging curves, usable
capacity, speed-dependent use, thermal behavior, efficiency, configurations and
observed history. The model stays on the owner's device.

Import, calculations and history remain local. Google Drive is optional and
owned by the user. Existing map and Drive requests are documented in
[Privacy](../PRIVACY.md). E through K remain roadmap items.
