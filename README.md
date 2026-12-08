# Dev Labs

Dev Labs is a browser workspace for developer practice. The first System Design exercise asks learners to design a URL shortener, draw its architecture, and draft its TypeScript interfaces.

- `frontend/` contains the Next.js home page, exercise brief, Excalidraw canvas, and CodeMirror editor.
- `backend/` contains the Express API and PostgreSQL draft storage.
- `shared/labs.ts` contains the exercise definition and starter snippets.

## Run locally

Use Node.js 24 or newer and a PostgreSQL database. The included Compose service provides a local PostgreSQL 17 instance.

```sh
npm ci
docker compose up -d --wait
cp .env.example .env
npm run dev
```

Open http://localhost:3000. Alternatively, set `DATABASE_URL` in the root `.env` to your own PostgreSQL connection URL. The API initializes its draft table on startup. The URL and port from the example file are intended for local development.

Use `npm run typecheck`, `npm run build`, and `npm start` for a production build and server. Next.js proxies the API on the same origin. Rebuild if you change `LAB_API_PORT`.

Guest drafts are attached to a private browser cookie. Clearing that cookie or changing browsers loses access to that guest draft. The canvas and snippets autosave, and revision checks prevent a stale tab from silently overwriting a newer draft. Export the diagram as PNG or Excalidraw JSON and download each TypeScript file from the editor. Snippets are saved as text for the exercise and self-review.

## Accounts

Create a Clerk application and set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in the root `.env`. Set `CLERK_AUTHORIZED_ORIGINS` to the exact frontend origins, including the HTTPS preview origin if used. Build again after changing the keys.

Signed-in learners can use **My labs** to resume drafts across browsers. Guest drafts are stored separately in the original browser. To reuse a guest diagram or snippet later, export it before switching to the account workspace. When Clerk keys are absent, the lab remains available in guest mode.

## HLD components

Open **Components** in the HLD toolbar. Search by name or alias, such as `Redis`, `Postgres`, or `Kafka`, or filter by category. Selecting a component inserts a diagram symbol or technology logo with an editable label. Logos travel with the draft and its exports. Boundary components use dashed outlines. The **Technology logos only** filter shows branded choices such as PostgreSQL, MongoDB, and Redis. Connect nodes with Excalidraw arrows and use native undo as you work.

The vendor-neutral catalog draws on [C4 abstractions](https://c4model.com/abstractions), the [AWS architecture icon categories](https://aws.amazon.com/architecture/icons/), and Microsoft’s [architecture styles](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/) and [cloud design patterns](https://learn.microsoft.com/en-us/azure/architecture/patterns/).

Technology marks come from [Simple Icons](https://simpleicons.org/) and generic symbols come from [Lucide](https://lucide.dev/). Brand marks identify the corresponding technologies.
