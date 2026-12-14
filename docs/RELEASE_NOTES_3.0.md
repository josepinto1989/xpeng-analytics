# XPENG Analytics 3.0.0-rc.4

**Local candidate only.** Release remains on hold pending the [manual gates](audit/RC4_MANUAL.md) and explicit approval. Review the [technical verdict](audit/RC4_READINESS.md) and [incident plan](audit/RC4_RELEASE_PLAN.md).

- The staging channel has separate storage, a visible label and no Drive access. Production retains the 2.8 database and preference names. Export before updating and after new edits.
- The active and previous saved copies use browser space. A stale tab must export before reloading. The separate recovery page exports local bytes without running the application.
- Drive checks the account, My Drive folder hierarchy and visible backup permissions. Shared or unverifiable destinations pause automatic sync, RAW and GPS uploads. Review Manage access and save again to retry. Existing backups are not removed. Changes during or after transfer can expose previously sent data. This was reproduced with synthetic services only.
- Drive still requires separate consent for each upload type. Each save uses additional quota. Distinct originals remain available until removed. Review versions before deleting anything.
- ZIP validation, vehicle confirmation, calendar boundaries, energy coverage, midnight tariffs, elapsed duration and WebKit storage have regression tests.
- Route Planner shows valid low-confidence settings. Editing XOS recomputes adjacent intervals and retains the same record in the portable file.

Do not re-save a 3.0 history with 2.8. Old staging tabs can still access the previous shared origin.

# XPENG Analytics 3.0.0-rc.2

**Staging candidate only.** The comparison baseline is RC1 (`fd1b762`). The feature freeze remains in place. This candidate covers the four P1 findings from the visual review. It does not authorise a production release.

## What changes on screen

### 1. Direction and assessment

Arrows show whether the displayed quantity rose or fell. In the 30-day synthetic example, distance now reads **↑ +23.1%**. Distance has no favourable direction. A higher cost also points up and carries an unfavourable assessment. Lower consumption and higher efficiency are both favourable. The assessment uses words as well as colour.

Changes use unrounded inputs. Percentages show at most one decimal place in the selected language. A small non-zero decrease reads **↓ <0.1%** in English or **↓ <0,1%** in Portuguese. An exact tie shows **0%** with no arrow. The overview also labels the tie as unchanged. Missing inputs, empty comparison windows or a non-positive percentage baseline give no percentage or arrow. A cost comparison needs complete prices in the same currency.

### 2. Consumption, efficiency and missing readings

For a positive consumption value `C` in kWh/100 km, efficiency in mi/kWh is `62.1371192237334 / C`. The percentage is `100 × (current − previous) / previous` **in the quantity on screen**. A reciprocal requires positive consumption. Changing units can therefore change both the sign and the magnitude of the percentage.

| Synthetic comparison | Consumption | Efficiency | Assessment |
|---|---|---|---|
| 20 to 15 kWh/100 km | ↓ −25% | ↑ +33.3% | Favourable |
| 30-day sample | ↑ +2.8% | ↓ −2.7% | Unfavourable |
| 7-day sample | ↓ −1% | ↑ +1% | Favourable |

This distinction also applies to observations, period and seasonal comparisons, monthly highlights and benchmark descriptions. Existing anomaly events and dismissal identifiers are preserved. In the battery range and trip temperature charts, imperial views use miles and °F alongside the relevant efficiency labels. A seasonal temperature difference of 5 °C is 9 °F. The 32-degree offset applies only to actual temperatures.

The monthly 10% threshold uses the unrounded change in the selected quantity. A fall from 20 to 18 kWh/100 km qualifies at exactly 10%. Previously, dividing before subtracting one could leave the result just below the threshold. A rise from 20 to 22 kWh/100 km qualifies in metric units, while the corresponding 9.09% drop in efficiency falls below the threshold. Which changes qualify and their ranking can therefore differ between units.

Daily consumption summaries use `100 × sum(net energy) / sum(distance)` over days with paired readings. A missing energy reading no longer dilutes consumption by adding its distance to that denominator. In the synthetic PDF case, four days of 100 km have net energy readings of 20, 15, missing and 25 kWh. The full distance remains **400 km**. The report uses **60 kWh over 300 km**, giving **20 kWh/100 km** or **3.1 mi/kWh**. Including all 400 km would give 15 kWh/100 km.

Personal charts keep missing readings out of aggregates. A measured drop from 20 to 0 kWh/100 km gives a 100% decrease in consumption. The corresponding efficiency is unavailable because division by zero is undefined. PDF charts draw higher values higher on the page, retain gaps and isolated points, and use a common zero for grouped bars. For the first two days above, the consumption line falls while the efficiency line rises. Peak speed follows the selected system too, so 110 km/h appears as 68.4 mph in imperial reports.

### 3. Personal consumption curve on mobile

The import control and chart grid can shrink to the available width. In the synthetic nine-band example RC1 showed seven bands at 360 CSS pixels and eight at 390. RC2 keeps all nine visible, including the 110–120 km/h band. The tooltip fits the narrow chart and can be opened by touch. The correction preserves the speed bands, underlying segments, filters and export options.

### 4. Light theme contrast

The shared muted and adverse text colours were adjusted in the light theme. The five measured examples now exceed the WCAG 2.2 AA threshold of 4.5:1 for normal text. The dark theme palette is unchanged.

| Text | RC1 | RC2 |
|---|---:|---:|
| Period label | 3.59:1 | 5.89:1 |
| Cockpit subtitle | 4.19:1 | 5.89:1 |
| Adverse change | 4.15:1 | 6.44:1 |
| No comparison | 3.45:1 | 5.74:1 |
| Tyre pressure | 3.83:1 | 6.36:1 |

## Compatibility and limits

- Existing `.xpeng` histories, chart definitions and local storage require no migration. CSV and JSON keep their existing field names and units, including `consumptionKwh100` in the curve data. Switching display units does not rewrite the history. PDF is a presentation export and can show the corrected numbers and plots described above.
- Processing stays local. Personal Google Drive remains optional. There is no new tracking or central storage. Validation uses synthetic data in isolated browser profiles and excludes personal Drive accounts.
- Browser viewport and touch emulation do not establish physical-device or Safari coverage. The contrast samples do not certify every screen or assistive technology. The secondary ZIP warning remains a separate [3.1 item](design/BACKLOG_3.1.md), alongside the other deferred findings. All 11 P2 items and the P3 preference remain outside RC2.
- The independent technical audit and production decision are separate steps.

See the [validation record](design/RC2_VALIDATION.md) for evidence and coverage, the [functional preservation matrix](design/FEATURE_PRESERVATION_MATRIX.md) for scope and the [staging workflow](STAGING.md) for rollback.
