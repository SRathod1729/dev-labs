# Dev Labs

Interview practice labs: a brief, an Excalidraw architecture canvas, and a TypeScript editor per exercise.

- `apps/frontend` — Next.js app. Read `apps/frontend/AGENTS.md` before changing Next.js code; this Next.js version differs from older docs.
- `apps/backend` — draft and run API (Prisma).
- `apps/runner` — runs learner code in Docker. The only process with Docker access; it takes jobs from the `code_runs` table, never from HTTP.
- `content/` — every lab as data. See "Lab content" below.
- `packages/shared` — `labs.ts` has client-safe types and helpers; `content.ts` loads `content/` on the server (backend, runner, and Next.js server components only).

Run `npm run typecheck` from the repo root before finishing any change.

## Lab content

Labs are data, not code. Add or change a lab by editing `content/`; platform code should not need to change.

- `content/catalog.json` lists the system design labs, the LLD modules and their labs (in order), and planned labs shown as coming soon.
- `content/labs/<slug>/lab.json` is one lab. A program lab has `starter` (TypeScript files); a service lab has `service` (endpoints, sample requests, load mix, targets). Field reference: the schemas in `packages/shared/content.ts`.
- Private grading fixtures live outside the repository under `DEV_LABS_PRIVATE_TESTS/<slug>.json`, readable only by the runner.
- `content/starters/` holds the starter templates and `manifest.json` (file name and comment style per language). Service templates repeat each `@each-route` block once per endpoint, so new labs get starters without writing any. Templates use only each language's standard library, since runs have no internet.
- Content is checked against the schemas when a process starts; a bad file stops it with the file and field named. Restart `npm run dev` after editing content.
- Never import `@dev-labs/shared/content` from a client component. Pass the data a client component needs as props from a server component.

## Code runner security

Learner code is untrusted. Keep every layer when changing the run path:

- The API (`apps/backend/src/runs`) requires a verified Clerk account, accepts only the language's starter file names (no other paths), caps sizes (100 KB per file, 200 KB total, 64 KB stdin), and rate-limits per owner (1 active run, 10 a minute) under an advisory lock.
- Only `apps/runner` talks to Docker. Never give the API or frontend Docker access, and never pass host environment variables or secrets into a container.
- Source and stdin are streamed into container tmpfs without host bind mounts. Disable Docker log storage and stop services that exceed the output cap.
- Containers start from `dockerArgs` in `apps/runner/src/sandbox.ts`: no network, read-only root, tmpfs work space, memory/CPU/PID/file limits, user nobody, all capabilities dropped, no-new-privileges. Do not remove a flag; add new limits to `limits`.
- Spawn `docker` with an argument array, never a shell string. Learner input must never become part of a command.
- Show program output as text only; never render it as HTML.
- After any change to the runner, run `npm run test:security` (needs Docker and the images: `npm run images -w apps/runner`, plus the base images it pulls). All checks must pass.
- Production requires Clerk keys and a Docker daemon with gVisor registered as `runsc`. Run the runner on its own host.

### Service labs

A lab with a `service` spec (`packages/shared/lab.ts`) is built as a running HTTP service, not a program. The runner starts it with the same hardening, then tests it with the probe (`apps/runner/probe`, a static Go binary) in a separate container on an isolated network. Standard Docker uses the service's loopback namespace. gVisor uses a private internal bridge with no host gateway. Keep the containers separate: never run the probe inside the learner's container, where their code could read hidden tests or change results.

- Sample requests, the load test, and targets live in the lab's `service` spec and are public. Hidden tests live only in the private fixture directory, which only the runner reads; never put them in `lab.json`, which reaches the browser. Hidden results return only their name and verdict. Submissions suppress learner-controlled output.
- A new service lab needs a public `lab.json` and an externally provisioned private grading fixture. If it needs a check the probe does not support yet (`ServiceRequest` in `packages/shared/lab.ts`), add it to the probe and the schema together. `npm run test:security` must still pass.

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
- Use real data from `content/` and the user's saved drafts. No invented statistics, testimonials, progress, or user counts.
- Avoid the generic generated-site look: no gradients, glows, rows of icon cards, or decorative code snippets.
- The landing page (`app/page.tsx`, `app/landing/`) is the one deliberate exception to the Workbench look: it has its own palette (`--dl-landing-*` tokens, light and dark with the theme toggle in its navigation) with the teal `--dl-landing-accent` and violet `--dl-landing-accent-2`. It may use the aurora glow (`.landing-aurora`), gradient headline text, and motion, all with reduced-motion fallbacks. It has its own navigation (`LandingNav`), not `SiteHeader`. Sections, in order: a centered hero with the newest-lab pill and a run console replaying that lab's real samples, load, and targets; a marquee of lab titles; a bento of the lab workflow; explore by component (the system map; components open real labs); the two tracks; common questions; a start band; and the footer. Design it as our own product; take ideas from other sites but never copy their layout, copy, or visual signature. Every count, lab, and code sample comes from `content/`; no testimonials, pricing, or invented results. Keep the menus, map, and FAQ usable with a keyboard and at phone widths, and respect reduced motion.
