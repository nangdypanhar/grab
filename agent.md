# Grab Partnership Portal

A prototype for Grab Cambodia's event partnership workflow. Organizers submit proposals, and Grab admins review, score, and respond — all in one portal. This is a **demo/ideation prototype**. The React app in `frontend/` runs a complete demo on its own and keeps its data in the browser (mock mode, the default). In live mode (`VITE_DATA_MODE=live`) it uses the NestJS API in `backend/`: accounts, private PDFs, proposals, manual offers and decisions. See `backend/README.md`. The API also has AI proposal evaluation (`/api/v1/proposal-evaluations`), which uses the Python service in `ai-engine/`; in live mode the reviewer's Summary page shows the result.

## Quick start

`frontend/` and `backend/` are separate npm projects, and `ai-engine/` is a Python project. Run commands inside the one you are working on; there is no root `package.json`.

```bash
cd frontend
npm install
npm run dev      # Vite dev server → http://localhost:5173
npm run build    # production build → dist/
npm run lint     # oxlint and the import-boundary check
npm test         # unit tests (node --test)
npm run test:e2e # browser tests against the build (Playwright)
npm run preview  # preview production build
```

```bash
cd backend
npm install
cp .env.example .env
npm run db:up          # start local PostgreSQL in Docker (localhost:5433); not needed for Supabase
npm run migration:run  # apply pending migrations
npm run start:dev      # API with reload → http://localhost:3001
npm run lint           # oxlint
npm test               # unit tests (Vitest)
npm run test:e2e       # e2e tests on their own local database grab_test
npm run db:down        # stop PostgreSQL, data is kept
```

The backend needs the AI engine running to evaluate proposals (everything else works without it):

```bash
cd ai-engine
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env   # then set GROQ_API_KEY
.venv/bin/python -m uvicorn api:app --port 8000   # http://127.0.0.1:8000
```

Requires Node 24+ (`.tool-versions` pins 26). The frontend needs no env vars; `VITE_DATA_MODE` and `VITE_API_URL` are optional (see `README.md`). The backend needs `.env`, plus Docker when using the local database.

## Tech stack

### Frontend

| Layer       | Tool                              |
|-------------|-----------------------------------|
| Framework   | React 19 (JSX, no TypeScript)     |
| Bundler     | Vite 8                            |
| Routing     | React Router 7 (`src/app/routes.jsx`) |
| Data        | TanStack Query 5, zod 4           |
| UI parts    | shadcn/ui on Radix (`src/shared/ui/shadcn`), used through `src/shared/ui` |
| Styling     | Tailwind CSS 4, and plain CSS with tokens (`src/shared/styles/tokens.css`) |
| Linter      | oxlint                            |
| Icons       | `lucide-react` through `Icon` in `src/shared/ui` |
| Tests       | `node --test`, Playwright         |

### Backend

| Layer      | Tool                                        |
|------------|---------------------------------------------|
| Framework  | NestJS 12 (TypeScript, ESM)                 |
| ORM        | TypeORM 1 via `@nestjs/typeorm` (the only ORM; do not add another) |
| Database   | PostgreSQL 17: Supabase or local Docker (`backend/docker-compose.yml`), chosen in `backend/.env` |
| Config     | `@nestjs/config`, reads `backend/.env`      |
| Tests      | Vitest                                      |
| Linter     | oxlint                                      |

### AI engine

Python 3.12, FastAPI, Docling with RapidOCR (reads documents), Groq via `groq` (extracts and checks). See `ai-engine/README.md`.

### Frontend state and navigation

React Router gives every page an address, and proposals keep theirs by ID. The filters, the order and the page of the queue are in the address too. TanStack Query holds what the features read. Forms use local `useState`.

## Folder structure

Top level:

```
frontend/      # React app
backend/       # NestJS API
ai-engine/     # Python service that reads and scores proposals
docs/          # Project docs, sample proposals
agent.md       # This guide
```

Backend:

```
backend/
├── .env.example              # Copy to .env (never commit .env)
├── docker-compose.yml        # Local PostgreSQL
├── test/                     # e2e tests, with their setup in test/support
└── src/
    ├── main.ts               # Starts the API on PORT
    ├── worker.ts             # Starts the evaluation worker
    ├── app.module.ts         # Root module
    ├── app.setup.ts          # HTTP boundary: prefix, versioning, origin check, validation, errors, OpenAPI
    ├── config/, common/      # Settings and HTTP helpers
    ├── database/             # Connection, restricted-role transactions (db.ts), migrations
    ├── cli/                  # seed, provision, logins, cleanup
    ├── proposal-evaluations/ # AI evaluation with ai-engine (/api/v1/proposal-evaluations)
    └── identity/, companies/, memberships/, company-config/, documents/,
        proposals/, notifications/, offers/, evaluation/   # one module each
```

Frontend (inside `frontend/`; other `src/...` paths in this guide are relative to it too, except in the backend section):

```
src/
├── main.jsx            # Entry point
├── app/                # Routes, layouts, screens that combine features, demo start page
├── features/           # One folder per part of the product
│   ├── identity/       # Session, account, people
│   ├── proposals/      # The case: its history, stages, queue, both dashboards, intake
│   ├── documents/      # PDF field, storage, viewer
│   ├── analysis/       # Score, criteria, evidence
│   ├── offers/         # Offer rules, builder, letter
│   ├── discussion/     # Thread, questions, answers, internal notes
│   └── notifications/  # Bell and read state
└── shared/             # api (client, errors, mode), ui, lib, styles
scripts/check-boundaries.mjs
tests/unit, tests/e2e
public/                 # Logo, favicon, sample PDFs
```

Read [`docs/frontend-architecture.md`](docs/frontend-architecture.md) before you change the frontend. It is the full standard; this is the short version.

Import rules, checked by `npm run lint`:

- `app` may import `shared` and the `index.js` of a feature, nothing deeper.
- A feature may import `shared` and itself. Two features meet in `app/screens`.
- `shared` imports only `shared` and packages.
- `@/` points to `src/`. Files that run in the unit tests (`model.js`, `mock.js` and what they use) import with relative paths.

Inside a feature: components call hooks, hooks call `api.js`, and `api.js` alone decides between `mock.js` and the backend. `model.js` holds the rules without React, `types.js` the data contracts as JSDoc.

Docs (at the project root):

```
docs/
├── flow.jpg                  # User flow diagram
├── frontend-architecture.md  # Standard for work on the frontend
├── ai-engine-api.md         # Every endpoint of the AI engine, and how to show and store its data
├── ai-engine-integration.md # Steps to connect and deploy the AI engine
├── frontend-migration.md     # Move from the prototype to React, known gaps
└── partnership-schemes.md    # Non-technical partnership scheme documentation
```

Every endpoint is under `/api/v1`, set in `src/app.setup.ts`. Every controller names its version and leaves the prefix out: `@Controller({ path: 'session', version: '1' })` answers on `/api/v1/session`. For a breaking change, add a second controller with `version: '2'` and keep the first one. E2e tests call `configureApp(app)` before `app.init()`.

Interactive API docs (Swagger) are on `http://localhost:3001/docs`, set up in `src/swagger.ts`. Give every new endpoint its `@Api...` decorators.

## Backend: sign-in

There is one sign-in: a JWT in an `HttpOnly` cookie, signed with `JWT_SECRET`. Endpoints and settings are in `backend/README.md`.

| Endpoint | What it does |
|---|---|
| `POST /api/v1/accounts` | Creates an organizer account and signs it in |
| `POST /api/v1/session`, `GET`, `DELETE` | Signs in, says who is signed in, signs out |

- Protect a route with `@SignedIn()` or `@SignedIn('staff')`, and read the caller with `@CurrentUser()`; both are in `src/identity/access.ts`.
- Sessions are stored, so signing out and removing access take effect on the next request.
- Passwords are scrypt hashes in `local_credentials`, apart from `users`.
- A write request needs the `Origin` of a configured portal (CSRF protection).

## Backend: AI proposal evaluation

All of these are for signed-in staff only.

| Endpoint | What it does |
|---|---|
| `POST /api/v1/proposal-evaluations` | Multipart upload, field `file` (PDF, DOCX or PPTX, up to 50 MB). Answers `202` at once with an `id` and `status: "processing"` |
| `GET /api/v1/proposal-evaluations/:id` | The evaluation. Poll it until `status` is `completed` or `failed` |
| `GET /api/v1/proposal-evaluations/by-proposal/:proposalId` | The latest evaluation of a proposal, `204` when it has none |
| `POST /api/v1/proposal-evaluations/retry/:proposalId` | Evaluates a proposal that has no evaluation, or a failed one |

Submitting a proposal starts its evaluation. In live mode the reviewer's Summary page shows it (`AiEvaluationCard`).

- `AiEngineClient` sends the file to `POST /evaluate` on the engine (`AI_ENGINE_URL`). Its `EngineResult` type mirrors the engine's response, so change both together. Fields inside `information` and `evaluation` keep the engine's snake_case names.
- `information` holds what was extracted (organizer, budget, timeline...) with page evidence and missing fields. `evaluation` holds the score out of 100, recommendation, and the reason and quotes for each check.
- `error` says why an evaluation failed and is safe to show to users.
- Documents are evaluated one at a time from an in-memory queue. Unfinished ones are marked `failed` when the API restarts, so run a single API instance. The uploaded file itself is not stored.
- The engine scores how complete a proposal is (7 criteria in `ai-engine/proposal_evaluator/criteria.py`). This is not the frontend's score, which rates fit with Grab (4 criteria in `src/features/analysis/model.js`) and sets the cash limit (`cashLimitFor` in `src/features/offers/model.js`). Do not swap one for the other.
- The proposal text is sent to Groq's API.
- The engine can also score with an evaluation framework (`evaluation_framework_engine/`) and advise reviewers, learning from their decisions (`reviewer_advisor/`). The backend and frontend do not use either yet. To connect them, follow [`docs/ai-engine-integration.md`](docs/ai-engine-integration.md). Every engine endpoint is in [`docs/ai-engine-api.md`](docs/ai-engine-api.md).
- When you change an endpoint or a field of the engine, update `docs/ai-engine-api.md` and `EngineResult` in the same task, and run `.venv/bin/python -m pytest -q` in `ai-engine/` (`pip install -r requirements-dev.txt` first). GitHub Actions does not run these tests.
- The engine saves frameworks, advice and decisions in `ai-engine/data` (the `ai-data` volume on the server).

## Backend: database and migrations

### Which database is used

`backend/.env` decides, for the app and every `migration:*` command (the e2e tests always use their own local database). `DATABASE_URL` is used when it is set; otherwise the separate `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` and `DB_NAME` values are.

- **Supabase**: the URL from the Supabase dashboard (host `aws-1-ap-southeast-1.pooler.supabase.com`). The `db.<ref>.supabase.co` host needs IPv6. SSL is turned on automatically, without verifying the server certificate (add Supabase's CA in `database.options.ts` before production); do not add `?sslmode=...`.
- **Local Docker** (`npm run db:up`): `postgresql://postgres:1234@localhost:5433/grab-db`, the default in `.env.example`, which also lists the same connection as `DB_*` values.

Supabase gives its public API roles (`anon`, `authenticated`) access to new tables in `public`. Every migration that creates a table must also run `ALTER TABLE "<table>" ENABLE ROW LEVEL SECURITY`, revoke those two roles, and give `grab_api` or `grab_worker` the grants and policies it needs, all added by hand to the generated `up` (see any of the existing migrations). Without a grant and a policy the application cannot read the new table: it works as those restricted roles, through `Db.as` in `src/database/db.ts`. On a new Supabase project, do the same once for TypeORM's own `migrations` table after the first `migration:run`.

### Required for AI agents

Whenever you add, change or remove an entity, do the migration in the same task, without waiting to be asked:

1. Check which database `backend/.env` points to (without printing the password). For local Docker, start it with `npm run db:up`. Apply pending migrations (`npm run migration:run`).
2. Generate the migration (`npm run migration:generate -- src/database/migrations/<Name>`). Do not write it by hand unless it is a data change or custom SQL.
3. Read the generated SQL and enable row level security on new tables (see above). If it drops a table or column, or could lose data, stop and ask the user before running it.
4. Apply it (`npm run migration:run`) and confirm with `npm run migration:show`.
5. Tell the user which migration was added and what it changes.

The task is not finished while an entity change has no migration. Supabase is the development database for now, so migrations may run there. Once it holds real data or serves a deployed app, ask the user before running or reverting any migration on it. Never turn on `synchronize`.

### How it works

- An **entity** (`*.entity.ts`) is a class describing one table.
- A **migration** is a file with the SQL to change the database (`up`) and undo that change (`down`).
- TypeORM records applied migrations in a `migrations` table, so each one runs once per database.
- `synchronize` is off and must stay off: it changes tables automatically and can delete data. Every schema change goes through a migration.
- The app does not run migrations at startup. Run them yourself, and before starting a new version when deploying.

### Changing the schema

1. Create or edit an entity, e.g. `src/submissions/submission.entity.ts`:

   ```ts
   import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

   @Entity('submissions')
   export class Submission {
     @PrimaryGeneratedColumn('uuid')
     id: string;

     @Column()
     title: string;
   }
   ```

2. For a new entity, register it in its feature module with `TypeOrmModule.forFeature([Submission])`, and import that module in `AppModule`. Inject it with `@InjectRepository(Submission)`.
3. With the database running and up to date, generate the migration:

   ```bash
   npm run migration:generate -- src/database/migrations/CreateSubmissions
   ```

4. Read the generated SQL. A renamed column is often generated as drop + add, which loses its data; edit it to a rename.
5. Apply it with `npm run migration:run`, then commit the entity and migration together.

### Commands

| Command (in `backend/`) | What it does |
|---|---|
| `npm run migration:generate -- src/database/migrations/<Name>` | Compares entities with the database and writes a migration |
| `npm run migration:create -- src/database/migrations/<Name>` | Creates an empty migration, for data changes or custom SQL |
| `npm run migration:run` | Applies all pending migrations |
| `npm run migration:revert` | Undoes the last applied migration |
| `npm run migration:show` | Lists migrations; `[X]` means applied |

### Rules

- Never edit a migration that is already shared or deployed. Add a new one.
- Entity files must end in `.entity.ts`, or the CLI will not find them.
- Relative imports in the backend end in `.js` (ESM), even for `.ts` files.
- `Submission` above is only an example; it does not exist.

## Design system

The parts are shadcn/ui in the Grab colours. `design-prototype-v2/` is the older design: it still shows what is on each page, not how buttons, fields and cards look. `src/shared/styles/theme.css` gives our colours to the names of shadcn/ui. All colors, shadows and spacing are variables in `src/shared/styles/tokens.css`:

| Token | Value | Use |
|---|---|---|
| `--primary`, `--primary-hover`, `--primary-active` | `#007a3d`, `#006633`, `#005229` | Buttons, links, active items |
| `--primary-soft`, `--green-300` | `#e5f5ec`, `#a6e0be` | Soft green areas |
| `--page`, `--surface`, `--sunken` | `#f6f8f7`, `#ffffff`, `#eef2f0` | Page, cards, inner areas |
| `--text`, `--text-secondary`, `--text-muted` | `#17211c`, `#4a5750`, `#5f6c65` | Text |
| `--border`, `--border-field`, `--border-strong`, `--focus` | `#dce3df`, `#c9d2cd`, `#7c8a83`, `#0b5cc4` | Lines, fields, empty steps, focus ring |
| `--info-*`, `--warning-*`, `--success-*`, `--offer-*`, `--danger`, `--danger-bg` | see the file | States. Declined is red |

- Score bands: Low 0 to 39, Fair 40 to 59, Good 60 to 79, Excellent 80 to 100 (`BANDS` in `src/features/analysis/model.js`). The striped gauge means that there is no score. A color never stands alone, the name of the band is always next to it.
- Dark green is for small areas such as the stub of a ticket. Cards are white.
- The notches of a white ticket are real holes (`ui.css`). Do not paint them in the colour of the page.
- The font is Inter, served from `src/shared/styles/`.
- An icon button needs hidden text (`.sr`) and `data-tip="View"`, which shows its name as a tooltip. Do not use `title`.
- Motion lives in `src/shared/styles/motion.css`, the gauge apart. It is CSS only, short, plays once (light moves over the skeleton of a loading page for as long as it loads), and is off for people who ask for reduced motion. Signing in and out fades from page to page with `navigate(to, { viewTransition: true })`. New cards in `main` or `.work`, dialogs and buttons get it without extra code.
- Reuse the parts in `src/shared/ui` (Button, Field, Form, Select, Dialog, WideTicket, Tag, Notice and more) before you write a new one. Every dropdown is `Select`, never a native `<select>`. If one is missing, add it from shadcn/ui (`npx shadcn@latest add <name>` in `frontend/`), then wrap it in `src/shared/ui`. Do not add another UI library.
- Corners: 12px for buttons, fields, dropdowns, filters and inner boxes, 16px for cards and menus. Round only for avatars and tags. Buttons and fields are 44px high.
- The line of a field or a dropdown is `--border-field`, a light grey. No dark lines around buttons and fields.
- Our CSS files are stronger than Tailwind classes. Never name a class like a Tailwind one (`grid`, `flex`): a unit test checks this.

## Key features

### Roles and access
Organizers see their own proposals only. Reviewers see all. `viewFor` in `src/features/proposals/model.js` removes notes, unsent offers, the reviewer and the analysis from everything an organizer reads. The session account owns a proposal; the contact in the form is only whom Grab writes to. Demo sign-in is simulated.

### One history per proposal
A case is a record with a list of entries (`sent`, `asked`, `replied`, `analysis`, `approval`, `offer`, `changes`, `accepted`, `declined`, `message`, `note`, `assign`, `task`). `commitCaseEvent` is the only way to add one. `ALLOWED` says who may do what at which stage, and a `commandId` makes a double click or a retry count once. `deriveCase` works out the stage, the offers, the score state and the tasks from the entries. Never store these separately.

### Analysis
The demo plays back recorded results (`src/features/analysis/fixtures.json`). An analysis can be pending, missing (no score), scored (0 included) or stale (new answers or a new PDF arrived after it).

### Offers
`prepareOffer` in `src/features/offers/model.js` decides whether an offer goes out or waits for approval. The terms that were checked are the terms that are sent. Older versions stay readable.

### Demo tools
The start page `/` signs in as a sample person, leads through one proposal and resets the data.

## Conventions

Frontend:

- Function components with hooks, plain `.jsx` files, no TypeScript
- Each feature has one CSS file. Use the tokens, not new hex values
- Icons through `Icon`; add new ones in `src/shared/ui/Icon.jsx`
- No comments unless they explain a "why" that the code does not show
- Links for pages, buttons for actions
- Errors of an action appear next to it (`ActionError`), and what the person entered stays
- Files that export components export nothing else (the linter checks this)

## What is NOT built yet

- Post-acceptance tasks exist in the demo only
- Live, the discussion (messages, questions, answers, internal notes) has no file attachments yet. Open pages update by themselves through Supabase Realtime when `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` (`backend/.env`) and `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (`frontend/.env.development.local`) are set. The channel is public and only says that something changed
- No AI and no PDF parsing in the frontend. Only `POST /api/v1/proposal-evaluations` reads and scores real documents. The `evaluation/` worker has the interfaces and a queue, with no service connected (`backend/README.md`)
- No mail provider and no email verification: invitation and password links are written to `backend/.outbox` in development
- No approval by leadership. Cash offers are refused in live mode; the demo simulates the approval
- Evaluation frameworks and advice for reviewers exist in the AI engine only, without backend routes or screens (`docs/ai-engine-integration.md`)
- Nothing is deployed
