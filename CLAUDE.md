# Dev Labs

Interview practice labs: a brief, an Excalidraw architecture canvas, and a TypeScript editor per exercise.

- `apps/frontend` — Next.js app. Read `apps/frontend/AGENTS.md` before changing Next.js code; this Next.js version differs from older docs.
- `apps/backend` — draft API (Prisma).
- `packages/shared/labs.ts` — lab content and catalog data, shared by both apps. New labs and planned labs go here.

Run `npm run typecheck` from the repo root before finishing any change.

## UI rules

Dev Labs has its own design system, **Workbench**: a quiet developer-tool look (warm paper, ink, one teal accent, Geist type). Every page must look like part of one product. Follow these rules for every new feature or page.

### Components

- Import UI from `apps/frontend/components` (`Button`, `LinkButton`, `Heading`, `Lozenge`, `Difficulty`, `Modal`, `Popover`, `ContextMenu`, `CommandPalette`, `SectionMessage`, `TextField`, `Select`, `Tabs`, `PaneDivider`). These are our own code, styled in `components/components.css`, and are meant to be edited.
- Do not install UI component libraries (Atlassian, MUI, shadcn, and so on). Build what is missing.
- Need a component that does not exist (dropdown menu, tooltip, spinner)? Add it to `components/` the same way: a small `.tsx` file, `ui-` prefixed classes in `components.css`, export from `components/index.ts`. Give it full keyboard support and visible focus, following the WAI-ARIA pattern for that widget.
- Components stay server-safe unless they need state or effects. Only then add `'use client'` (see `tabs.tsx`).
- Use `LinkButton` for navigation and `Button` for actions. Never style a raw `<a>` or `<button>` as a button in page CSS.
- Primary buttons are ink (`appearance="primary"`), at most one per view. Teal is for selection, links, progress, and the "available" state, never for large fills.
- Icons come from `lucide-react`, 16px inside buttons and fields, 20px elsewhere. Navigation and rows use text, not icons.

### Tokens and styling

- Every color, radius, shadow, and font comes from a `--dl-*` token in `app/css/tokens.css` (light values on `:root`, dark values on `[data-color-mode="dark"]`). No raw hex values outside that file. Add a token there, with both light and dark values, before using a new color.
- `app/css/styles.css` maps the most used tokens to short names (`--ink`, `--muted`, `--subtlest`, `--border`, `--surface`, `--raised`, `--accent`, `--accent-soft`, `--primary`); use those in page CSS.
- Type: Geist for interface text, Geist Mono for code and for small uppercase labels (`.ui-eyebrow`, column headers, counts). Use the `--dl-text-*` font shorthands. Headings are weight 600 with slight negative tracking.
- Spacing in multiples of 4px (8, 12, 16, 24, 32). Radius: 4px small parts, 6px buttons and fields, 10px panels. Borders are 1px `--border`; use `--dl-color-line-strong` only for inputs and emphasis.
- Elevation is rare: `--dl-shadow-raised` for lead panels only, `--dl-shadow-overlay` for modals and menus.
- Page CSS goes in `app/css/styles.css`, grouped by page, with plain class names. Add a mobile rule (`max-width: 680px`) for any new layout; no horizontal scroll at phone width.
- Check every change in both light and dark mode.
- Save CSS and TSX files as UTF-8. On Windows, do not rewrite files with Python's default `open()`; a non-UTF-8 byte makes Next.js drop the whole stylesheet. Use the editor tools or Node with `"utf8"`.

### Page patterns

- Signed-in pages use `<SiteHeader active="...">`, which renders the left rail (Home, Lab catalog, My labs, then Tracks with counts). Signed-out pages get the slim top bar from the same component. Then `<main className="home ...">` (max width 1152px).
- Start a page with a page header (`.page-header`): optional `.ui-eyebrow`, `Heading` (`xlarge` for page titles), one line of description, at most one primary action on the right, and a 1px rule below.
- Lead with the user's next step, not a summary: the dashboard opens with the Resume panel (`ResumeLab`).
- Show collections as rows (`.row-list` > `.row`): title (with a `small` subline), muted meta, `Difficulty` dots, and a text action ("Open", "Resume") on the right. Rows that cannot be opened get `.row-disabled` and a `Lozenge` saying "Coming soon". Use a `.section-head` with a teal text link above a list.
- Difficulty is always the `Difficulty` component (three dots), never a coloured label. Status is a `Lozenge` (dot and text): Available `inprogress`, Coming soon `default`, success `success`, failure `removed`.
- Empty and error states are one plain sentence in `.empty-state` (dashed outline) or a `SectionMessage`.
- Grid paper (`.resume-paper`, `.redirect-preview`) marks a place where diagrams live. Do not use it as decoration elsewhere.

### Tone and content

- Write copy in sentence case, plain and specific, with no marketing language or exclamation marks.
- Use real data from `packages/shared/labs.ts` and the user's saved drafts. No invented statistics, testimonials, progress, or user counts.
- Avoid the generic generated-site look: no gradients, glows, rows of icon cards, or decorative code snippets.
- The landing page is built from the same parts as the app: an eyebrow and headline, the interactive example from an available lab inside a panel, numbered steps (01, 02, 03), and lab rows. Keep the example usable with a keyboard and at phone widths.
