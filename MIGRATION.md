# HSIM-2D React migration plan

## Phase 1: source review

The supplied HTML and UI scripts define a canvas based floor-plan editor, three menu groups, modal forms for places and staff, assignments, local/file persistence, CSV and DXF import, CSV results export, three side-panel tabs, theme switching, and simulation controls. Canvas coordinates use metres; place and staff records are stored in a model object and linked by IDs. Editing can occur during a run.

The provided `index.html` references `js/engine/*`, `js/model/*`, reporting modules, and `js/main.js`, but none are present in the repository. Therefore the original simulation algorithms, default definitions, DXF parser, demo builders, validation helpers, and exact serialization implementation cannot be migrated or compared. The React implementation keeps a compatible top-level model shape (`format`, `name`, `places`, `staff`, `links`, `dxf`, `settings`) and provides working frontend workflows; it cannot reproduce missing engine behavior exactly.

## Phases 2–7: implementation

1. Establish Vite, React, TypeScript, and typed HSIM model definitions.
2. Build the application shell with accessible Menu/Create/Assignments navigation, responsive workspace, status panel, and control bar.
3. Build reusable native dialogs for place/staff editing, settings, imports, persistence, and confirmations.
4. Render a typed floor plan on canvas with grid, zoom, pan, place movement, selection, and connections.
5. Implement staff lists and assignment workflows, model settings, browser/file save and load, CSV staff import/export, and themes.
6. Keep run controls visible and derive displayed patient-flow information from the frontend demo engine's processed events. Do not display fabricated patient-flow charts or export fabricated result rows.

## Phase 8: verification

Build and run the Vite TypeScript compiler. Manually exercise the implemented workflows in the browser when a browser runtime is available. Full simulation parity and DXF parsing remain dependent on recovering the missing original engine/model files.

## UI refinement update

The existing React layout was refined in place: clearer header/navigation alignment, a guided empty canvas state, updated responsive spacing and visual hierarchy, and a visible engine-unavailable notice. The synthetic patient-flow graph was removed, result export now reports that no result data exists, and labels distinguish the workspace clock from simulation metrics. Menus, editing, canvas gestures, assignments, persistence and configuration workflows remain available.

## Latest refinement

Before the frontend demo engine was added, simulation playback, stop, reset, step and speed controls were disabled while the engine was absent. Demo models remain unavailable because no demo-model source was supplied. Connect toggles an active state and gives explicit two-step instructions. New places are arranged on a visible canvas grid, and a resize observer redraws the canvas as the workspace changes size. Sidebar spacing was reduced.

## Project structure cleanup

Removed the unreferenced legacy root UI scripts and stylesheet after confirming the active HTML entry is Vite's React entry. Moved the reusable dialog to `src/components/dialogs/Modal.tsx` and application CSS to `src/styles/app.css`. Kept domain types in `src/types/model.ts`, enabled TypeScript unused-local checking, and removed dead save/download helpers that no longer had callers. See README for the current source map.

## Canvas and navigation behavior

Navigation dropdowns are controlled by one React state value, close on outside pointer input or Escape, and are positioned from their trigger within viewport bounds. Place creation uses collision-checked grid candidates based on room footprints. Camera fit derives zoom and center from all place bounds; wheel and toolbar zoom preserve the world coordinate under the cursor or viewport center. Place dimensions remain model-space values. Labels use readable screen-space type, collision suppression, and off-screen filtering.

## Verification note

The production TypeScript/Vite build passes. A local headless browser run exercised repeated Menu/Create/Assignments switching, Escape and outside-click closing, viewport-clamped menu positioning, creation and spacing of an 18-place layout, toolbar and wheel zoom, Fit-to-view without changing model dimensions, manual dragging, and connection creation.

## Frontend demo simulation engine

The React app now includes a modular, frontend-only demo engine in `src/simulation/`. Runtime patients, queues, clock, events and derived counters remain separate from the persisted hospital model. The engine uses model places, links, generator intervals and hours, flow probabilities, staff assignments, service settings, bed groups, nurse ratios and shifts. Staff service values convert doctor/nurse minutes and technician/admin seconds into internal seconds. OPD and lab use place `avg` minutes; pharmacy uses a five-minute configured demo default. Night shifts span 22:00 through 06:00.

Only shortest paths through saved connections are followed. Unreachable required stages are marked blocked rather than skipped. Patients who cannot access ward capacity remain queued. Ward admissions require a vacant configured bed and enough assigned nurses on shift under the ward ratio. The canvas displays patient status markers; the Live panel and CSV export derive information from engine state and recorded events.

Play toggles simulation playback, Stop pauses, Reset restores the configured start state and seed, Step advances one simulation minute, and the speed slider sets simulated seconds per real second. The UI identifies this as a frontend demo, not a clinically validated hospital operations model. Focused engine tests run with `npm test` and cover route selection, FIFO queue safety, shift boundaries, ward staffing/capacity, service-time unit conversion, and seeded determinism.

## Staff tab empty states and responsive layout

Staff filters now show role-specific empty-state text and descriptions. The All filter's Add staff action opens a role selector before reusing the existing staff form; individual role filters open that role's existing form directly. The list continues to filter by role. The sidebar and panel content now enforce shrink-safe widths, the filter row scrolls horizontally when needed, and empty-state copy wraps and stays centered without causing horizontal overflow. Staff filter and empty-state coverage is included in `npm test`.

## Staff assignment form values

Configuration selects now initialize from the form target and retain the user's native selection for `FormData` submission. Staff assignment options store place IDs, and role-specific eligible locations match the Assign workflow. Empty assignment values normalize to `null`; selected IDs normalize to numbers. The Staff tab resolves numeric IDs to place names and distinguishes an unknown/deleted place ID from an unassigned record. Browser autosave and model JSON save/load continue to persist the numeric `assigned` field. Regression tests cover OPD, ward, lab and pharmacy assignments, editing, null handling, ID zero, JSON round trips, and Assignments menu selection modes.

Role mappings are now explicit across the Assignments menu, staff editor, bulk auto-assignment, CSV import, and runtime lookup: doctors to OPD, technicians to Lab, admins to Pharmacy, and nurses to Ward. Legacy unsupported and orphaned assignment IDs remain visible and are preserved on an untouched staff edit; newly selected assignments must match the role mapping. These restrictions reflect the current engine paths and do not add workflow behavior.

## Simulation analytics

The Live panel derives waiting times, staff utilization, and bed occupancy from the engine event log. Queue waits pair each queue-entry with the next service-start at that place, or ward admission for a ward queue. Current unfinished queue waits are reported as ongoing elapsed waits. Average, maximum, and nearest-rank 90th percentile include completed and ongoing periods without counting an entry twice.

Service-start and service-finish events carry the selected staff ID. Staff service time is the simulated interval between those events, plus accrued time for a service still in progress. Utilization divides that work by the staff record's on-shift simulation time multiplied by its configured staff-pool count. Off-shift time is excluded. Doctor, technician, and admin service utilization is reported per assigned service staff record; nurses are reported through ward on-shift staffing and configured capacity instead.

Ward admissions and bed-release events drive an occupancy history. Current occupied beds come from current admitted patients; the history also supports time-weighted occupancy. Menu exports distinguish the full raw event log (*-events.csv) from a calculated analytics summary (*-analytics.csv). The event log is retained for the full run so historical calculations and raw exports are not silently truncated; as with the existing retained patient list, memory use grows with long simulations.

## Model validation and migration

Model JSON is validated at autosave, browser-save, file-import, file-export, and startup boundaries. Places and staff must be arrays; IDs must be unique non-negative safe integers; place types and staff roles must be known; numeric geometry, capacity, service, group, and settings values must be finite and within supported bounds. Links with missing place references and staff assignments that are orphaned or role-incompatible are retained with warnings rather than dropped. Numeric string IDs and settings are converted to numbers with warnings.

The identifiable unversioned legacy shape, where the format marker is missing, migrates to HSIM-2D. Missing links and DXF data become empty arrays. Missing, null, or malformed settings use the documented emptyModel defaults: start hour 6, lab probability 0.35, pharmacy probability 0.6, admission probability 0.12, walking speed 1.2, and seed 42. Missing required places/staff arrays and invalid numeric or type values are errors. Autosave keeps a previous valid backup and quarantines malformed primary data before recovery overwrites it. No migration is inferred for unknown format markers.