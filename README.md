# Grab Partnership Portal

A prototype web application for managing external partnership proposals submitted to **Grab Cambodia**. Built as a functional demo to showcase how organizers submit event sponsorship requests and how Grab reviewers review, analyze, and respond using AI-assisted tools.

> **Status**: Prototype. By default the frontend is a demo with sample data and simulated AI, kept in the browser. In live mode it uses the NestJS API for accounts, private PDFs, proposals, manual offers and decisions. The API can also evaluate proposals with AI (`/api/v1/proposal-evaluations`), but the frontend does not use that yet.

For backend work, start with the [A1 master plan](docs/backend-plan/A1-master-plan.md). It links the eight implementation steps, proposed database schema, REST contract and verification checklist.

---


## Quick Start

Frontend (works on its own):

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Backend (`DATABASE_URL` in `.env` sets the database; the default is local PostgreSQL in Docker):

```bash
cd backend
npm install
cp .env.example .env
npm run db:up          # only for the local database
npm run migration:run
npm run start:dev      # http://localhost:3001
```

To evaluate proposals, also run the AI engine (Python 3.12):

```bash
cd ai-engine
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env.example .env   # then set GEMINI_API_KEY
.venv/bin/python -m uvicorn api:app --port 8000
```

See [`ai-engine/README.md`](ai-engine/README.md) for how scoring works.

To use the frontend with this API, add accounts and set `VITE_DATA_MODE=live`: see [`backend/README.md`](backend/README.md). See [`agent.md`](agent.md) for the API endpoints, database and migrations.

## Tech Stack

| Layer     | Technology                        |
| --------- | --------------------------------- |
| Framework | React 19 + Vite 8                 |
| Styling   | shadcn/ui, Tailwind CSS, design tokens |
| Routing   | React Router 7                    |
| Language  | JavaScript (JSX) in the frontend, TypeScript in the backend |
| Data      | TanStack Query, zod; demo data in localStorage and IndexedDB |
| Backend   | NestJS 12, TypeORM, PostgreSQL; used in live mode |
| AI engine | Python, FastAPI, Docling, Gemini |

---

## What This Portal Does

The start page (`/`) is the entry to the demo. It signs you in as a sample person of either role, and it can lead you through one proposal from both sides. Open two browser tabs to have both roles next to each other.

#### Organizer (external partner)
- Sends a proposal: contact details and one PDF, up to 10 MB
- Follows the state of each proposal
- Answers questions from Grab, and can add an updated PDF
- Accepts an offer, asks for changes or declines

#### Reviewer (Grab)
- Sees all proposals in a queue with filters
- Reads the AI analysis next to the PDF, with a link from each claim to its page
- Asks questions, writes an offer or declines
- Keeps internal notes that the organizer never sees

### AI score
The score (0 to 100) counts four criteria: audience fit (30), mobility demand (25), measurable value (20) and brand visibility (25). These are starting weights, defined in [`frontend/src/features/analysis/model.js`](frontend/src/features/analysis/model.js). Check them against past partnerships before you rely on them.

| Score | Name |
| --- | --- |
| 80 to 100 | Excellent |
| 60 to 79 | Good |
| 40 to 59 | Fair |
| 0 to 39 | Low |

A score of 0 is a score. Without enough evidence there is no score, and the page says so.

### Offers
An offer has parts (cash, GrabRide, GrabFood, GrabExpress, In-App Visibility), duties for the organizer and a note. Each sent offer is a version that stays readable. The score limits the cash that a reviewer may offer alone. Above the limit, or when the event budget can reach $50,000, leadership approves the offer first (simulated in the demo). Rules: [`docs/partnership-schemes.md`](docs/partnership-schemes.md) and [`frontend/src/features/offers/model.js`](frontend/src/features/offers/model.js).

### Life of a proposal
```
new -> asked -> replied -> offer -> accepted
                             |  ^
                             v  |
                           changes
```
Reviewers can also send an offer straight from `new`, and both sides can decline. Every action is one entry in the history of the proposal. The thread, the state, the queue and the notifications all follow from these entries.

---

## Project Structure

`backend/` holds the NestJS API and `ai-engine/` the Python service it uses. The React app is in `frontend/`. See [`docs/frontend-architecture.md`](docs/frontend-architecture.md) for the standard to work by, and [`docs/frontend-migration.md`](docs/frontend-migration.md) for the move to this version.

## Demo data and configuration

The frontend needs no configuration. These optional variables go in `frontend/.env.development.local`, which only `npm run dev` reads. For a build, set them in the build environment:

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_DATA_MODE` | `mock` | `live` sends every request to the backend. Discussion, clarification questions, tasks and AI analysis are hidden there: the backend does not have them |
| `VITE_API_URL` | `/api/v1` | Address of the backend in live mode |

In the demo, records are in localStorage (keys that start with `grab-demo/`) and PDFs are in IndexedDB (`grab-demo-files`). They stay in one browser. "Start over" on the start page brings back the sample data. The demo day is always 26 December 2026, so that the sample dates stay true.

Sign-in, approval and AI are simulated. Any password works, and anyone who can open the page can use either role. Do not put confidential proposals in the demo.

---

## Docs & Sample Proposals

Reference documents are in the `docs/` folder:

```
docs/
  flow.jpg                                            # User flow diagram
  partnership-schemes.md                              # Standard schemes vs. special cases (offer rules)
  sample-proposals/
    README.md                                          # Detailed description of each document
    Chip-Mong-Retail-x-Grab-Partnership-Proposal.pdf   # Corporate 12-month partnership ($101K value)
    YFE-Event-Report-InKind.pdf                        # Post-event in-kind sponsorship report
    50th-SSEAYP-Proposal-Grab.pdf                      # Youth program with 5 sponsorship tiers
    Grab-x-DICHI-Techpreneur-2.0.pdf                   # Grab Cambodia company intro deck
```

See [`docs/sample-proposals/README.md`](docs/sample-proposals/README.md) for a detailed breakdown of each document and how it informed the portal's design.

These real proposals shaped:
- The "What they offer us / What they want from us" card layout
- Promo scheme structure (ride discounts with caps, food vouchers, in-app visibility)
- Tiered partnership levels (Premium / Standard / Basic)
- Value estimation and benefits matrix approach

---

## Future Roadmap

1. **Discussion** — Questions, answers, messages and tasks in the backend
2. **Real AI** — Analysis of the submitted PDF
3. **Agreement drafting** — Partnership agreements after an offer is accepted
4. **Reports** — Results of partnerships and use of promo codes

---

## Build, checks and hosting

Run these in `frontend/` (Node 24 or newer):

```bash
npm run dev            # development server
npm run build          # static files in dist/
npm run preview        # serve dist/ on http://localhost:4173
npm run lint           # oxlint and the import-boundary check
npm test               # unit tests of the rules and the demo data
npm run test:e2e       # browser tests against the build (first time: npx playwright install chromium)
npm run test:e2e:live  # the same journey against the real API and a local database
```

The demo is one app and one static deployment; live mode also needs the API (see [`backend/README.md`](backend/README.md)). The host must serve `index.html` for every address that is not a file, or direct links such as `/reviewer/proposals/tech-startup-summit` give a 404. The app expects to be at the root of its domain.

Vercel reads [`vercel.json`](vercel.json) in the project root: it builds `frontend/` and sets this fallback. Keep the "Root Directory" of the Vercel project empty. If it is set to `frontend`, move the file there and remove the `frontend` parts from its commands and paths.
