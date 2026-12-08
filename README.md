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
