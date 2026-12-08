# Dev Labs

Interview practice labs: a brief, an Excalidraw architecture canvas, and a TypeScript editor per exercise.

- `apps/frontend` — Next.js app. Read `apps/frontend/AGENTS.md` before changing Next.js code; this Next.js version differs from older docs.
- `apps/backend` — draft API (Prisma).
- `packages/shared/labs.ts` — lab content and catalog data, shared by both apps. New labs and planned labs go here.

Run `npm run typecheck` from the repo root before finishing any change.

## UI rules

Every page must look like part of one product, built on the Atlassian Design System (ADS). Follow these rules for every new feature or page.

### Components

- Import UI from `apps/frontend/components` (`Button`, `LinkButton`, `Heading`, `Lozenge`, `SectionMessage`, `TextField`, `Select`, `Tabs`). These are our own code, styled in `components/components.css`, and are meant to be edited.
- Do not install or import `@atlaskit/*` component packages. The only Atlassian packages are `@atlaskit/tokens` (design tokens) and `@atlaskit/css-reset`.
- Need a component that does not exist (modal, dropdown menu, tooltip, table, spinner)? Add it to `components/` the same way: a small `.tsx` file, `ui-` prefixed classes in `components.css`, export from `components/index.ts`, and match the ADS component's sizes, states, and keyboard behaviour (https://atlassian.design/components).
- Components stay server-safe unless they need state or effects. Only then add `'use client'` (see `tabs.tsx`).
- Use `LinkButton` for navigation and `Button` for actions. Never style a raw `<a>` or `<button>` as a button in page CSS.
- Icons come from `lucide-react`, 16px inside buttons and fields, 20px elsewhere.

### Styling

- Colors, radii, spacing, and fonts come from ADS tokens: `var(--ds-*, <light fallback>)`. No raw hex values except as a token fallback. `app/styles.css` maps tokens to short names (`--ink`, `--muted`, `--subtlest`, `--border`, `--surface`, `--raised`, `--blue`, `--blue-soft`, `--brand`); use those in page CSS.
- `app/global.css` is generated from `@atlaskit/tokens`. Do not edit it; run `npm run tokens -w apps/frontend` after upgrading tokens.
- Type scale: body 14px/20px, headings weight 653 via `Heading`. Spacing in multiples of 4px (8, 12, 16, 24, 32, 40). Radius 3–4px. Borders 1px `--border`; table headers get a 2px bottom border.
- Page CSS goes in `app/styles.css`, grouped by page, with plain class names. Add a mobile rule (`max-width: 680px`) for any new layout; no horizontal scroll at phone width.
- Save CSS and TSX files as UTF-8. On Windows, do not rewrite files with Python's default `open()`; a non-UTF-8 byte makes Next.js drop the whole stylesheet. Use the editor tools or Node with `"utf8"`.

### Page patterns

- Content pages use `<SiteHeader>` then `<main className="home ...">` (max width 1120–1200px, centred).
- Start a page with a page header: `Heading` on the left, one line of description, actions on the right (one primary button at most), and a 1px rule below.
- Show collections as tables (`.lab-table`) with small grey column headers, not as card grids. Use `Lozenge` for status and difficulty: Easy `success`, Medium `moved`, Hard `removed`, Available `inprogress`, Coming soon `default`.
- Put supporting details in a narrow right column (`.details-panel`, about 280px) that stacks under the main content on small screens.
- Empty and error states are one plain sentence (`.empty-state`) or a `SectionMessage`.

### Tone and content

- Write copy the way an Atlassian product does: sentence case, plain and specific, no marketing language or exclamation marks.
- Use real data from `packages/shared/labs.ts`. No invented statistics, testimonials, or user counts.
- Avoid the generic generated-site look: no gradients, glows, rows of icon cards, or decorative code snippets.
- The home page has one brand band (`.home-band`): a flat `--ds-background-brand-boldest` background with the page header, a few facts derived from lab data, and a real diagram (`home-diagram.tsx`). Visual weight comes from showing real product content like this, not from decoration. Other pages use the plain page header.
