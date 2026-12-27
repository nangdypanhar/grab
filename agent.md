# Grab Partnership Portal

A prototype for Grab Cambodia's event partnership workflow. Organizers submit proposals, and Grab admins review, score, and respond — all in one portal. This is a **demo/ideation prototype**. The React app in `frontend/` still keeps all its data in React state. The NestJS API in `backend/` has one feature, AI proposal evaluation, which uses the Python service in `ai-engine/`. The frontend is not connected to it yet.

## Quick start

`frontend/` and `backend/` are separate npm projects, and `ai-engine/` is a Python project. Run commands inside the one you are working on; there is no root `package.json`.

```bash
cd frontend
npm install
npm run dev      # Vite dev server → http://localhost:5173
npm run build    # production build → dist/
npm run lint     # oxlint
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
npm run test:e2e       # e2e tests, need the database running
npm run db:down        # stop PostgreSQL, data is kept
```

The backend needs the AI engine running to evaluate proposals (everything else works without it):

```bash
cd ai-engine
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env   # then set GEMINI_API_KEY
.venv/bin/python -m uvicorn api:app --port 8000   # http://127.0.0.1:8000
```

Requires Node 24+ (`.tool-versions` pins 26). The frontend needs no env vars. The backend needs `.env`, plus Docker when using the local database.

## Tech stack

### Frontend

| Layer       | Tool                              |
|-------------|-----------------------------------|
| Framework   | React 19 (JSX, no TypeScript)     |
| Bundler     | Vite 8                            |
| Styling     | Tailwind CSS 3 + custom theme     |
| UI components | shadcn/ui (Tailwind 3 version, themed with Grab colors) |
| Linter      | oxlint                            |
| Icons       | Inline SVGs; `lucide-react` only with shadcn/ui |
| Rich text   | TipTap 3 (`@tiptap/react`, StarterKit, Highlight) |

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

Python 3.12, FastAPI, Docling with RapidOCR (reads documents), Gemini via `google-genai` (extracts and checks). See `ai-engine/README.md`.

### Frontend state and navigation

No router — navigation is managed via a `view` state string in `App.jsx`. No state management library — plain `useState` / `useCallback`.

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
└── src/
    ├── main.ts               # Starts the API on PORT
    ├── app.module.ts         # Root module: config + database connection
    ├── proposal-evaluations/ # Upload a proposal, evaluate it with the AI engine, read the result
    └── database/
        ├── database.options.ts   # Connection settings shared by the app and the CLI
        ├── data-source.ts        # Used only by the TypeORM CLI
        └── migrations/           # Migration files, committed to git
```

Frontend (inside `frontend/`; other `src/...` paths in this guide are relative to it too, except in the backend section):

```
src/
├── main.jsx                  # Entry point, renders <App />
├── App.jsx                   # Root component: all state, role switching, demo mode, navigation
├── index.css                 # Tailwind directives + custom animations
├── components/
│   ├── admin/                # Grab admin-only components
│   │   ├── AdminReview.jsx       # Admin detail view: AI scoring, discussion, offer builder, approve/decline
│   │   └── AdminOverview.jsx     # Admin dashboard overview with pipeline stats
│   ├── organizer/            # Event organizer-only components
│   │   ├── EventForm.jsx         # 2-step form: (1) Contact info + Upload document → (2) Review & Submit
│   │   ├── EventSubmitted.jsx    # Confirmation screen after submission with progress tracker
│   │   └── EventStatus.jsx       # Organizer view of a single submission's status and discussion
│   ├── ui/                   # shadcn/ui components, added with its CLI
│   └── shared/               # Components used by both roles
│       ├── Navbar.jsx            # Top nav bar with logo, role switcher, notifications, demo toggle
│       ├── Dashboard.jsx         # Home view: stat tiles, submission table, admin overview toggle
│       ├── DiscussionThread.jsx  # Chat-style discussion thread between organizer and admin
│       ├── DocumentList.jsx      # File list display with preview modal
│       ├── PartnershipFlow.jsx   # Visual partnership lifecycle flowchart
│       ├── GrabLogo.jsx          # SVG Grab logo + GrabPartnership lockup
│       ├── Ticket.jsx            # Reusable ticket-card UI (header, sections, tear line, fields)
│       ├── Toast.jsx             # Toast notification system (SplitToast for demo mode)
│       ├── NotificationBell.jsx  # Bell icon with notification dropdown
│       ├── StatTile.jsx          # Stat card used in dashboard
│       ├── CollapsibleText.jsx   # Expandable text block
│       ├── RichTextEditor.jsx    # TipTap editor with toolbar (offer letters)
│       └── RichText.jsx          # Sanitized read-only renderer for editor HTML
├── lib/
│   └── utils.js              # cn(): merges Tailwind classes, used by shadcn/ui
├── data/
│   ├── discussion.js         # Discussion thread helpers, default clarification questions
│   ├── scoring.js            # AI scoring criteria and weights (4 dimensions, total 100)
│   ├── partnershipSchemes.js # Partnership levels (Basic/Standard/Premium), budget rules
│   └── ticketFormat.js       # Date formatting utility for ticket-style display
public/
├── favicon.svg
```

Docs (at the project root):

```
docs/
├── flow.jpg                  # User flow diagram
├── partnership-schemes.md    # Non-technical partnership scheme documentation
```

## Backend: AI proposal evaluation

| Endpoint | What it does |
|---|---|
| `POST /proposal-evaluations` | Multipart upload, field `file` (PDF, DOCX or PPTX, up to 50 MB). Answers `202` at once with an `id` and `status: "processing"` |
| `GET /proposal-evaluations/:id` | The evaluation. Poll it until `status` is `completed` or `failed` |

- `AiEngineClient` sends the file to `POST /evaluate` on the engine (`AI_ENGINE_URL`). Its `EngineResult` type mirrors the engine's response, so change both together. Fields inside `information` and `evaluation` keep the engine's snake_case names.
- `information` holds what was extracted (organizer, budget, timeline...) with page evidence and missing fields. `evaluation` holds the score out of 100, recommendation, and the reason and quotes for each check.
- `error` says why an evaluation failed and is safe to show to users.
- Documents are evaluated one at a time from an in-memory queue. Unfinished ones are marked `failed` when the API restarts, so run a single API instance. The uploaded file itself is not stored.
- The engine scores how complete a proposal is (7 criteria in `ai-engine/proposal_evaluator/criteria.py`). This is not the frontend's score, which rates fit with Grab (4 criteria in `scoring.js`) and sets the cash limit. Do not swap one for the other.
- The proposal text is sent to Google's Gemini API.

## Backend: database and migrations

### Which database is used

`backend/.env` decides, for the app, the e2e tests and every `migration:*` command. `DATABASE_URL` is used when it is set; otherwise the separate `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD` and `DB_NAME` values are.

- **Supabase**: the URL from the Supabase dashboard (host `aws-1-ap-southeast-1.pooler.supabase.com`). The `db.<ref>.supabase.co` host needs IPv6. SSL is turned on automatically, without verifying the server certificate (add Supabase's CA in `database.options.ts` before production); do not add `?sslmode=...`.
- **Local Docker** (`npm run db:up`): `postgresql://postgres:1234@localhost:5433/grab-db`, the default in `.env.example`, which also lists the same connection as `DB_*` values.

Supabase gives its public API roles (`anon`, `authenticated`) access to new tables in `public`. Every migration that creates a table must also run `ALTER TABLE "<table>" ENABLE ROW LEVEL SECURITY`, added by hand to the generated `up`. The backend still has full access because it owns the tables. On a new Supabase project, do the same once for TypeORM's own `migrations` table after the first `migration:run`.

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

## Design system / color codes

Defined in `frontend/tailwind.config.js` under `theme.extend.colors.grab`:

| Token                | Hex       | Usage                                    |
|----------------------|-----------|------------------------------------------|
| `grab-green`         | `#00B14F` | Primary brand green, buttons, links       |
| `grab-green-hover`   | `#009E47` | Button hover state                        |
| `grab-green-active`  | `#00873D` | Button active/pressed state               |
| `grab-green-dark`    | `#006C31` | Dark green accents                        |
| `grab-green-darker`  | `#005339` | Admin header background (`#00875A` also used) |
| `grab-green-50`      | `#E5F7ED` | Light green backgrounds                   |
| `grab-dark`          | `#1C1C1C` | Primary text color                        |
| `grab-neutral-700`   | `#6E6E6E` | Secondary text                            |
| `grab-neutral-500`   | `#9A9A9A` | Placeholder text                          |
| `grab-neutral-200`   | `#E5E5E5` | Borders                                   |
| `grab-neutral-50`    | `#F7F7F7` | Page background                           |
| `grab-error`         | `#D93A2B` | Error states                              |
| `grab-warning`       | `#9A6A00` | Warning states                            |
| `grab-info`          | `#1A6ED8` | Info states                               |
| `grab-success`       | `#00873D` | Success states                            |
| `grab-yellow`        | `#FFD84D` | Accent yellow                             |

Additional hardcoded colors used in components:
- Admin header green: `#00875A`
- Potential badges: High `#10b981`, Medium `#f59e0b`, Low `#ef4444`
- Purple accent (sponsorship): `#8b5cf6`

**Border radius tokens**: `grab-sm` (4px), `grab-md` (8px), `grab-lg` (12px), `grab-xl` (16px).

**Font**: Inter (via system fallback stack). The GrabPartnership logo uses Poppins for the word mark.

## UI components (shadcn/ui)

shadcn/ui is the UI component library for the frontend. Its components are copied into `frontend/src/components/ui/`, so they are our code and can be edited.

Add a component (run in `frontend/`):

```bash
yes '' | npx shadcn@2.3.0 add dialog --yes
```

`yes ''` answers the CLI's React 19 question, which otherwise waits for a key press.

Use it:

```jsx
import { Button } from '@/components/ui/button';

<Button onClick={onSave}>Save</Button>
<Button variant="outline" size="sm">Cancel</Button>
```

Rules:

- Always use `shadcn@2.3.0`. `shadcn@latest` is for Tailwind 4 and this project uses Tailwind 3. Do not run `shadcn init`; it is already set up (`components.json`).
- Before building a standard control by hand, check `components/ui/` first, then add it from shadcn/ui. Do not add another UI library (MUI, Ant Design, Chakra).
- Keep `Ticket` for summary/review cards. Do not rewrite existing screens to shadcn/ui unless the user asks.
- Colors come from the variables in `src/index.css`, set to the Grab palette (`primary` is Grab green). Use `bg-primary`, `text-muted-foreground` and so on, not new hex values. If a Grab color changes in `tailwind.config.js`, change the variable too.
- Pass extra classes through `className`; components merge them with `cn()` from `@/lib/utils`.
- `@/` points to `frontend/src/`.
- After adding a component, check `git diff` for unexpected changes to `tailwind.config.js` and `src/index.css`, then run `npm run build`.

## Key features

### Dual-role system
The app has two roles toggled via the navbar dropdown:
- **Organizer**: submits proposals, views status, responds to questions, accepts/declines offers
- **Grab Admin**: reviews submissions, sends clarification questions, builds offers, approves/declines

### Submission lifecycle
Submissions move through states: `review` → `waiting` → `decision` → `closed` (success/declined). State transitions are managed in `App.jsx` via `handleUpdateLifecycle`.

### EventForm (organizer)
Two-step form:
1. Upload proposal document (PDF/DOC/DOCX/PPTX) + Contact information (name, phone, email)
2. Review & Submit — ticket-style preview of uploaded document and contact details

### AI scoring (admin)
Each submission gets an AI score (0–100) based on four criteria defined in `src/data/scoring.js`:
- Audience fit (max 30)
- Mobility demand (max 25)
- Measurable value (max 20)
- Brand visibility (max 25)

New submissions get a random score from 50 to 89 (`addEventSubmission` in `App.jsx`). It does not use the backend's AI evaluation yet.

### Partnership offers (admin)
Partnership levels (Premium/Standard/Basic) are not shown in the UI. The score only sets an internal cash limit (`levelForScore().cashCap` in `src/data/partnershipSchemes.js`: $5,000 at score ≥ 75, $3,000 at ≥ 55, none below).
- **Overview tab**: plain application summary (event details, contact, budget, audience, offer/ask) + documents. No analysis.
- **AI Analysis tab** (read-only): recommendation (partner / negotiate / decline) with cost and reach numbers, the AI's recommended deal, negotiation plan, conditions, risks, score breakdown. All "AI" output is rule-based (`buildRecommendation` in `AdminReview.jsx`).
- **Decision bar**: pinned to the bottom of the review; the AI's recommended action is the primary button.
- **AI Draft Offer**: rich-text letter (TipTap) on the left; on the right the editable package (sponsorship type, editable cash amount, promo scheme toggles, starting from the AI deal; the letter is rewritten automatically on package changes until the admin edits it by hand), items needing approval, terms and a note; send bar pinned to the bottom. The chosen sponsorship type is saved on the submission when the offer is sent.

### Discussion thread
Every AI suggestion (decision bar, recommendation, sponsorship type, cash amount, each scheme) is wrapped in `AiWhy`: tapping it opens a popover with the reasons (`buildRecommendation().why` or the scheme's `reason`). Discussion tabs show real unread counts per viewer (`unreadCount` / `markSeen` in `src/data/discussion.js`, stored as `event.seen`); offers and offer accept/decline (`kind: 'offer-response'`) are logged in the thread. Both sides can chat freely (`MessageComposer` in `DiscussionThread.jsx`, `kind: 'message'`; does not change the stage). The admin's structured question list is still available and moves the application to `waiting`.
Chat-style thread between organizer and admin, stored per submission. Supports clarification questions, replies with file attachments, offer messages, and negotiation.

### Demo / split-screen mode
Toggle from the navbar — shows organizer and admin panels side by side so you can demo the full flow in one screen. Cross-panel notifications (toast + bell) show real-time interaction.

### Notification system
- **Toast**: appears on the sender's side confirming an action
- **Bell**: appears on the receiver's side as a notification to act on

## Conventions

Frontend:

- All components are function components with hooks
- No TypeScript — plain `.jsx` files
- Styling is Tailwind utility classes inline, no CSS modules or styled-components
- Use shadcn/ui for new standard UI (buttons, inputs, dialogs, dropdowns, tabs); see "UI components (shadcn/ui)"
- Icons are inline SVGs. `lucide-react` is allowed inside shadcn/ui components and next to them
- No comments unless explaining a non-obvious "why"
- `useCallback` is used for event handlers passed as props
- Form state uses a single `useState` object updated via a generic `update(field, value)` helper
- The `Ticket` component system (`Ticket`, `TicketHeader`, `TicketSection`, `TicketField`, `TicketTear`) is the standard card pattern — use it for any summary/review UI

## What is NOT built yet

- The backend only evaluates proposals; it does not store submissions, offers or discussions. The frontend does not call it and keeps all data in React state
- No authentication or user accounts, in the frontend or the API
- No real file upload — files are captured client-side only (name + size)
- No PDF parsing in the frontend — the form collects only the document file reference and contact info
- No persistence in the frontend — refreshing the page resets everything
- No routing library — view state is a string
