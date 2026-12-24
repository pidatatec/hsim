# HSIM-2D frontend

React + TypeScript frontend for the HSIM-2D hospital layout editor.

## Development

- `npm install` installs dependencies.
- `npm run dev` starts the Vite development server.
- `npm run build` runs TypeScript checks and creates the production build.
- `npm run preview` serves the production build locally.

## Source layout

```text
src/
  components/
    dialogs/       Reusable model, staff, import, and save/load dialogs
  styles/          Application theme and responsive layout
  types/           HSIM model and domain types
  App.tsx           Application state and feature composition
  main.tsx          React entry point
  vite-env.d.ts     Vite and CSS module declarations
index.html          Vite HTML entry point
MIGRATION.md        Migration notes and known engine limitations
```

The old standalone JavaScript UI files were removed because the Vite app does not load them. The simulation engine and original demo/DXF modules were not supplied, so the frontend reports those capabilities as unavailable.
