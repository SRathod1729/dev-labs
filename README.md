# Dev Labs

Dev Labs is a browser workspace for system design and low-level design practice. Each lab pairs a problem brief with an Excalidraw canvas for the design and a Monaco code editor, and runs the learner's code in a sandbox.

- **System design labs** (URL shortener, rate limiter) are built as real HTTP services. Run starts the service and sends sample requests; Submit adds hidden tests and a load test with latency and error targets.
- **Low-level design labs** (45 lessons in 8 stages, from reading diagrams to machine-coding case studies) are modeled on the canvas and coded in TypeScript, JavaScript, Python, Java, C#, Go, or C++, then run with their output in a console.

## Repository layout

```
apps/frontend/    Next.js app: landing page, problems list, LLD learning path, lab workspace
apps/backend/     Express API: drafts, runs, progress (Prisma + PostgreSQL)
apps/runner/      Runs learner code in Docker. The only process with Docker access
content/          Every lab as data: catalog, lab definitions, hidden tests, starter templates
packages/shared/  Lab types and helpers (labs.ts) and the server-side content loader (content.ts)
```

The root npm workspace links the apps to the private `@dev-labs/shared` package. Run commands from the repository root.

### Backend

```
apps/backend/
  server.ts               Loads content, connects to the database, starts the API
  prisma/schema.prisma    Data model: lab_drafts, code_runs
  prisma/migrations/      Versioned database changes
  src/
    app.ts                Express setup and middleware order
    config.ts             Environment configuration
    middleware/           Guest and Clerk sessions, API error responses
    drafts/               Draft endpoints, validation, revision checks
    runs/                 Queue a run and read its result; size and rate limits
    progress/             Attempted and solved status per lab
```

### Runner

```
apps/runner/
  server.ts               Loads content, checks Docker, works the queue
  src/worker.ts           Claims queued runs from code_runs (FOR UPDATE SKIP LOCKED)
  src/sandbox.ts          Hardened docker run for programs; all limits in one place
  src/service.ts          Starts a learner's HTTP service and tests it with the probe
  src/languages.ts        Image, compile, and run command per language
  probe/                  Static Go test client for service labs
  images/                 Custom images (TypeScript with tsx, Go with a warm build cache)
  test/                   Security and service-lab suites
```

## Run locally

You need Node.js 24 or newer, PostgreSQL, and Docker (Docker Desktop on Windows and macOS). The included Compose service provides PostgreSQL 17.

```
npm ci
docker compose up -d --wait
cp .env.example .env
npm run db:deploy
npm run images -w apps/runner
npm run dev
```

Open http://localhost:3000. `npm run dev` starts three processes: the API, the runner, and Next.js. `npm run images` pulls the language images and builds the custom ones (about 3 GB, once). Without them, the first run in each language has to download its image and can time out. The runner prints `Runner ready` with the Docker version once it can start containers; if Docker is not running it warns and runs fail until Docker answers.

To use your own database, set `DATABASE_URL` in `.env`. Prisma Migrate initializes the database before startup.

For a production build, run `npm run typecheck`, `npm run build`, and `npm start`. Next.js proxies the API on the same origin. Rebuild if you change `LAB_API_PORT`.

## Lab content

Labs are data. Adding or changing a lab means editing `content/`, not platform code.

```
content/
  catalog.json                    System design labs, LLD stages and their lessons, planned labs
  labs/<slug>/lab.json            One lab: brief, review checklist, and its starter or service spec
  starters/manifest.json          File name and comment style per language
  starters/service/*.tmpl         HTTP server template per language
  starters/program/*.tmpl         Program template per language
```

- A **program lab** has `starter`: its TypeScript files. Other languages get a starter built from the program templates and the lab brief.
- A **service lab** has `service`: endpoints, sample requests, a load mix, and latency and error targets. Its starters are generated from the service templates, with one stubbed route per endpoint, so a new service lab needs no starter code. Starters use only each language's standard library because runs have no internet access.
- Probe checks available to service labs: status, `Location`, response headers, exact JSON values and list lengths by path, values captured from one response and used in a later request, and `repeat` for bursts. See `ServiceRequest` in `packages/shared/lab.ts`.

Every process checks the content against the schemas in `packages/shared/content.ts` when it starts. A broken file stops it with the file and field named, for example `content/labs/rate-limiter/lab.json is invalid: service.load.rps: expected number`. Restart `npm run dev` after editing content.

To add a service lab: write `lab.json` under `content/labs/<slug>/`, add the slug to `catalog.json`, and provision fresh private fixtures outside the repository, restart, and run `npm run test:security`.

## Running code safely

Learner code is untrusted. Each layer below is required; see the runner security rules in `CLAUDE.md` before changing the run path.

- **API:** requires a session, accepts only the lab's starter file names, caps sizes (100 KB per file, 200 KB per run, 64 KB of input), and allows one active run and ten runs a minute per learner.
- **Separation:** only the runner talks to Docker. It accepts no network requests; it takes jobs from the `code_runs` table. No host environment variables or secrets enter a container.
- **Container:** no network, read-only root file system, a small tmpfs work space, memory, CPU, process, and file-size limits, user `nobody`, all capabilities dropped, and `no-new-privileges`. Programs stop after 5 seconds and output stops at 64 KB.
- **Service labs:** the probe runs in its own container that joins only the service's loopback network, so learner code cannot read hidden tests or change results. Hidden tests report only their name and verdict.
- **Output** is shown as text and never rendered as HTML.

`npm run test:security` runs attack programs (infinite loops, memory and fork bombs, network access, writes to system files, output floods, path traversal) and the service-lab suite against Docker. All checks must pass after any runner change.

Code runs and results require a verified Clerk session, including during local development. Guest drafts are available in development without Clerk keys.

For production, use Docker with isolated bridge support, configure both Clerk keys, and set `RUNNER_DOCKER_RUNTIME=runsc`. The runner checks that Docker has registered gVisor and refuses to start otherwise. Run the runner on a dedicated host with a private connection to the queue database. Use the queue database credentials only on services that need them.

Put fresh grading fixtures outside the repository. Set `DEV_LABS_PRIVATE_TESTS` on the runner to a directory containing `<lab-slug>.json` files with a nonempty `tests` array using the sample request schema. Service submissions require a private fixture. Public sample runs remain available with a signed-in account. Replace previously published fixtures with fresh cases because they remain visible in Git history. Submissions suppress service logs, and hidden results expose the test name and pass status.

## Database migrations

Run `npm run db:migrate -- --name describe_change` locally after changing the schema. Use `npm run db:deploy` to apply committed migrations to a deployment database before starting the API and runner. The `dev` and `typecheck` scripts generate Prisma Client automatically; you can also run `npm run db:generate`.

For a database initialized by a Dev Labs version from before Prisma Migrate, run the following once from the repository root. The SQL keeps existing draft rows and brings older table layouts up to date; the resolve command records it as the baseline.

```
npx prisma db execute --schema apps/backend/prisma/schema.prisma --file apps/backend/prisma/migrations/20261208000000_init_lab_drafts/migration.sql
npx prisma migrate resolve --schema apps/backend/prisma/schema.prisma --applied 20261208000000_init_lab_drafts
npm run db:deploy
```

## Accounts

Create a Clerk application and set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env`. Set `CLERK_AUTHORIZED_ORIGINS` to the exact frontend origins, including an HTTPS preview origin if you use one. Build again after changing the keys.

With Clerk configured, every page except the landing page and sign-in requires an account, and so does the API. Signed-in learners resume drafts across browsers from My labs and the dashboard. Without Clerk keys, the app runs in local guest mode: drafts and runs are attached to a private browser cookie, and clearing it loses access to them.

## Workspace

- **Drafts** autosave the canvas, every language's files, the chosen language, and the review checklist. Revision checks stop a stale tab from silently overwriting a newer draft.
- **Code editor:** Monaco, themed to match the app, with a language picker, a right-click menu, a command palette (F1), and Format (Shift+Alt+F). TypeScript and JavaScript use Monaco's formatter; Python, Java, C#, Go, and C++ use WebAssembly builds of Ruff, clang-format, and gofmt, loaded on first use. Monaco and the formatters load from the jsDelivr CDN.
- **Run and Submit** (Ctrl+Enter runs) show results in a console under the editor, which can be collapsed for a full-height editor.
- **Layout:** put the problem on the left, right, or top; maximize or minimize panels; use focus mode or full screen. The choice is remembered per browser.
- **Export** the diagram as PNG or Excalidraw JSON, and download the current file from the editor.

### HLD components

Open Components in the canvas toolbar. Search by name or alias, such as Redis, Postgres, or Kafka, or filter by category. Selecting a component inserts a diagram symbol or technology logo with an editable label. Logos travel with the draft and its exports. Boundary components use dashed outlines. The Technology logos only filter shows branded choices such as PostgreSQL, MongoDB, and Redis. Connect nodes with arrows and use undo as you work.

The vendor-neutral catalog draws on C4 abstractions, the AWS architecture icon categories, and Microsoft's architecture styles and cloud design patterns. Technology marks come from Simple Icons and generic symbols from Lucide. Brand marks identify the corresponding technologies.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | none | PostgreSQL connection URL (required) |
| `LAB_API_PORT` | `4101` | Port the API listens on; Next.js proxies `/api` to it |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | none | Clerk keys; without them the app runs in guest mode |
| `CLERK_AUTHORIZED_ORIGINS` | localhost origins | Frontend origins allowed to send Clerk sessions |
| `RUNNER_CONCURRENCY` | `2` | Runs the runner executes at once |
| `RUNNER_DOCKER_RUNTIME` | none | Container runtime for runs, e.g. `runsc` for gVisor |
| `DOCKER_BIN` | `docker` | Docker CLI path; on Windows the runner also checks Docker Desktop's install folder |
| `DEV_LABS_CONTENT` | nearest `content/` | Content folder to load |

### Company-tagged LLD practice

The Problems catalog filters by company. Tags are based on the public [LeetCode company-wise community collection](https://github.com/liquidslr/leetcode-company-wise-problems). Adapted exercises link to their public problem and the company lists that include it. The tags describe community reports. Classic case studies draw on [Awesome Low-Level Design](https://github.com/ashishps1/awesome-low-level-design).
