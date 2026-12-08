<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Dev Labs UI rules

The full rules are in `CLAUDE.md` at the repo root. Read its "UI rules" section before building any page or feature. In short:

- Use the components in `components/` (`Button`, `LinkButton`, `Heading`, `Lozenge`, `SectionMessage`, `TextField`, `Select`, `Tabs`). Add missing components there in the same style; never install `@atlaskit/*` component packages.
- Style with Atlassian tokens (`var(--ds-*)`) or the short names in `app/css/styles.css`. No raw hex except as a token fallback. Do not edit the generated `app/css/global.css`.
- Typography uses the Dev Labs type families in `app/css/typography.css`.
- Pages: `SiteHeader`, a page header with one primary action, tables for collections, a narrow details column, a mobile layout at 680px.
- Copy: sentence case, specific, no marketing tone. Real data from `packages/shared/labs.ts` only.
- Keep files UTF-8; a bad byte makes Next.js drop the whole stylesheet.
