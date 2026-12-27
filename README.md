# Grab Partnership Portal

A prototype web application for managing external partnership proposals submitted to **Grab Cambodia**. Built as a functional demo to showcase how organizers submit event sponsorship requests and how Grab admins review, analyze, and respond using AI-assisted tools.

> **Status**: Prototype / Demo — uses mock data and simulated AI. The NestJS backend can evaluate real proposals with AI, but the frontend does not use it yet.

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

See [`agent.md`](agent.md) for the API endpoints, database and migrations, and [`ai-engine/README.md`](ai-engine/README.md) for how scoring works.

## Tech Stack

| Layer     | Technology                        |
| --------- | --------------------------------- |
| Framework | React 19 + Vite 8                 |
| Styling   | Tailwind CSS 3, shadcn/ui         |
| Language  | JavaScript (JSX) in the frontend, TypeScript in the backend |
| State     | React `useState` (no external lib)|
| Backend   | NestJS 12, TypeORM, PostgreSQL (not connected to the frontend yet) |
| AI engine | Python, FastAPI, Docling, Gemini |

---

## What This Portal Does

### Two User Roles

The app has a **split-screen demo mode** showing both roles side by side, or can be viewed as individual panels.

#### 1. Organizer (External Partner)
- Submits a partnership/sponsorship proposal via a multi-step form
- Tracks application status (Under Review, In Discussion, Offer Sent, etc.)
- Responds to admin questions and uploads additional documents
- Accepts or declines partnership offers from Grab

#### 2. Admin (Grab Internal)
- Views all submitted proposals in a dashboard with status filters
- Reviews detailed proposal information (event details, budget, sponsorship type)
- Reads AI-generated analysis with scoring across 4 criteria
- Takes action: Reject, Request Discussion, or Provide Offer
- Uses **AI Draft Proposal** to generate partnership offers with promo scheme recommendations

---

## Key Features

### AI Scoring System
Every submitted proposal receives an automated score (0-100) based on 4 criteria:
- **Audience Fit** (max 30) — How closely attendees match Grab's target users
- **Mobility Demand** (max 25) — How likely the event is to drive rides and deliveries
- **Measurable Value** (max 20) — How easily results can be tracked (promo redemptions, sign-ups, attendance)
- **Brand Visibility** (max 25) — Logo placement and digital exposure opportunities

These are starting weights, defined in `frontend/src/data/scoring.js`. They should be validated against past partnership outcomes rather than treated as a formal model.

Scores determine the event's potential rating: High (70+), Medium (45-69), Low (<45).

### AI Draft Proposal (Provide Offer Flow)
When an admin clicks "Provide Offer", the system:
1. Shows an AI generating animation
2. Produces a full draft proposal including:
   - **Partnership level** (Premium / Standard / Basic) based on AI score
   - **What Grab provides** vs **What the organizer provides**
   - **Promo scheme recommendations** — toggleable cards for:
     - GrabRide discount codes (caps, redemption limits)
     - GrabFood vouchers (order discounts)
     - GrabExpress delivery fee waivers (large events)
     - In-App Visibility (geo-targeted banners, push notifications)
   - Estimated total value that updates as schemes are toggled
   - Optional notes field
3. Admin reviews, customizes, then sends the offer

Promo recommendations scale based on event size, AI score, and sponsorship type.

#### Within scheme vs. special cases
Not every request fits the standard schemes. The draft proposal sorts the organizer's asks into two groups:
- **Within scheme**: ride/food/delivery promos, in-app visibility, and cash **up to the level's cap** (Premium $5,000 · Standard $3,000 · Basic none). These appear as toggleable promo cards.
- **Special cases**: cash above the cap, co-branded merchandise, recruitment booths, venue/training/catering, logistics, merchant/vendor partnerships, and budgets of $50,000+. These appear in the collapsible **Outside Standard Schemes** card with an AI suggestion each.

Full rules and how each sample application is classified: [`docs/partnership-schemes.md`](docs/partnership-schemes.md). The rules are defined in [`frontend/src/data/partnershipSchemes.js`](frontend/src/data/partnershipSchemes.js).

### Admin Review Tabs
- **Overview** — Proposal metadata, full detail table, what organizer offers vs wants
- **AI Analysis** — Score breakdown with expandable criteria, AI brief with strengths/concerns/recommendation

### Discussion Flow
Every exchange between Grab and the organizer lives in one **Discussion** thread, shown the same way on both sides:
- **Questions**: admin sends custom questions (optionally requesting updated documents); the organizer replies with text and file attachments.
- **Offer**: when the admin sends an offer, a summary of it is posted to the thread. The organizer can **Accept**, **Request Changes**, or **Decline**.
- **Negotiation**: "Request Changes" posts the organizer's message to the thread and moves the application back to review, marked **Action required** for the admin, who can send a revised offer or ask follow-up questions.
- **Decline**: the admin picks reasons (AI pre-selects them from weak scores) and writes a message; the organizer sees both in the thread and on their status page.

Offers also include a **partnership duration** and **next steps**, both editable in the AI draft.

### Lifecycle Stages
```
review → waiting (discussion) → decision (offer sent) → closed (success/declined)
```

---

## Project Structure

`backend/` holds the NestJS API and `ai-engine/` the Python service it uses. The React app is in `frontend/`:

```
frontend/src/
  App.jsx                    # Root app, demo mode, mock data, routing
  main.jsx                   # Entry point
  index.css                  # Global styles, Tailwind, animations
  components/
    Navbar.jsx               # Top navigation bar with Grab logo
    Dashboard.jsx            # Admin + Organizer dashboard views
    AdminReview.jsx          # Proposal review, AI analysis, draft proposal
    EventForm.jsx            # Multi-step proposal submission form
    EventStatus.jsx          # Organizer's proposal tracking view
    EventSubmitted.jsx       # Submission confirmation screen
    GrabLogo.jsx             # Reusable Grab SVG logo
    NotificationBell.jsx     # Bell icon with notification dropdown
    Toast.jsx                # Toast notification component
docs/
  flow.jpg                   # User flow diagram
```

### Key Components in AdminReview.jsx

| Component              | Purpose                                              |
| ---------------------- | ---------------------------------------------------- |
| `AdminReview`          | Main review page with hero header, tabs, action bar  |
| `AiDraftProposal`      | AI-generated offer with promo scheme cards            |
| `AiBriefInline`        | AI analysis grid (strengths, concerns, recommendation)|
| `AskMoreForm`          | Discussion question builder                          |
| `AcceptedScreen`       | Offer sent confirmation with promo summary            |
| `RejectedScreen`       | Decline confirmation                                 |
| `generatePromoSchemes` | Generates promo recommendations based on event data   |
| `generateBrief`        | Creates AI analysis text from scoring criteria         |

---

## Mock Data

All data lives in `App.jsx` as `INITIAL_SUBMISSIONS` — 9 sample proposals with varying:
- Sponsorship types (In-kind Only, In-kind + Cash)
- Budget ranges (Under $1K to $50K)
- Lifecycle stages (review, waiting, decision, closed)
- AI scores (28 to 89)
- Event sizes (32 to 2,000 attendees)

No backend is called. The AI scoring and analysis are deterministic functions that run client-side.

---

## Design Conventions

- **Layout**: All pages use `max-w-6xl mx-auto px-4 sm:px-6 py-8` to align content under the navbar's Grab logo
- **Colors**: Grab green (`#00B14F`, `#00875A`) for primary actions; standard gray/emerald/amber/red for states
- **Border radius**: `rounded-grab-md` / `rounded-grab-lg` custom classes (defined in `index.css`)
- **Responsive**: Mobile-first with `sm:` breakpoints. Tables hide less-important columns on small screens
- **Animations**: `animate-fade-in`, `fade-slide-up`, collapsible sections with CSS transitions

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

Based on stakeholder feedback, planned features include:
1. **Agreement Drafting** — Generate standard partnership agreements after offer acceptance
2. **Real AI Integration** — Connect to LLM API for actual proposal analysis
3. **Document Upload** — Full file upload/preview for proposal attachments
4. **Multi-reviewer Workflow** — Assign proposals to specific team members
5. **Analytics Dashboard** — Partnership metrics, conversion rates, promo code usage

---

## Contributing

This is a prototype built for internal demonstration. To run locally:

```bash
git clone <repo-url>
cd grab/frontend
npm install
npm run dev
```

Build the frontend for production (from `frontend/`):
```bash
npm run build
npm run preview
```
