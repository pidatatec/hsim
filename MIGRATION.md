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
6. Keep the clock controls visible but identify them as workspace-clock controls while the engine is unavailable. Do not display fabricated patient-flow charts or export fabricated result rows.

## Phase 8: verification

Build and run the Vite TypeScript compiler. Manually exercise the implemented workflows in the browser when a browser runtime is available. Full simulation parity and DXF parsing remain dependent on recovering the missing original engine/model files.

## UI refinement update

The existing React layout was refined in place: clearer header/navigation alignment, a guided empty canvas state, updated responsive spacing and visual hierarchy, and a visible engine-unavailable notice. The synthetic patient-flow graph was removed, result export now reports that no result data exists, and labels distinguish the workspace clock from simulation metrics. Menus, editing, canvas gestures, assignments, persistence and configuration workflows remain available.

## Latest refinement

Simulation playback, stop, reset, step and speed controls are disabled with explanations while the engine is absent. Demo models are shown as unavailable rather than offered as an action. Connect now toggles an active state and gives explicit two-step instructions. New places are arranged on a visible canvas grid, and a resize observer redraws the canvas as the workspace changes size. Sidebar spacing was reduced.

## Project structure cleanup

Removed the unreferenced legacy root UI scripts and stylesheet after confirming the active HTML entry is Vite's React entry. Moved the reusable dialog to `src/components/dialogs/Modal.tsx` and application CSS to `src/styles/app.css`. Kept domain types in `src/types/model.ts`, enabled TypeScript unused-local checking, and removed dead save/download helpers that no longer had callers. See README for the current source map.

## Canvas and navigation behavior

Navigation dropdowns are controlled by one React state value, close on outside pointer input or Escape, and are positioned from their trigger within viewport bounds. Place creation uses collision-checked grid candidates based on room footprints. Camera fit derives zoom and center from all place bounds; wheel and toolbar zoom preserve the world coordinate under the cursor or viewport center. Place dimensions remain model-space values. Labels use readable screen-space type, collision suppression, and off-screen filtering.

## Verification note

The production TypeScript/Vite build passes. A local headless browser run exercised repeated Menu/Create/Assignments switching, Escape and outside-click closing, viewport-clamped menu positioning, creation and spacing of an 18-place layout, toolbar and wheel zoom, Fit-to-view without changing model dimensions, manual dragging, and connection creation.
