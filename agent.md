# GrabGrow — Partnership Portal

A front-end prototype for Grab Cambodia's event partnership workflow. Organizers submit proposals, and Grab admins review, score, and respond — all in one portal. This is a **demo/ideation prototype** with no backend; all data lives in React state.

## Quick start

```bash
npm install
npm run dev      # Vite dev server → http://localhost:5173
npm run build    # production build → dist/
npm run lint     # oxlint
npm run preview  # preview production build
```

Requires Node 24+ (`.tool-versions` pins 26). No backend, no database, no env vars needed.

## Tech stack

| Layer       | Tool                              |
|-------------|-----------------------------------|
| Framework   | React 19 (JSX, no TypeScript)     |
| Bundler     | Vite 8                            |
| Styling     | Tailwind CSS 3 + custom theme     |
| Linter      | oxlint                            |
| Icons       | Inline SVGs (no icon library)     |
| Rich text   | TipTap 3 (`@tiptap/react`, StarterKit, Highlight) |

No router — navigation is managed via a `view` state string in `App.jsx`. No state management library — plain `useState` / `useCallback`.

## Folder structure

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
├── data/
│   ├── discussion.js         # Discussion thread helpers, default clarification questions
│   ├── scoring.js            # AI scoring criteria and weights (4 dimensions, total 100)
│   ├── partnershipSchemes.js # Partnership levels (Basic/Standard/Premium), budget rules
│   └── ticketFormat.js       # Date formatting utility for ticket-style display
public/
├── favicon.svg
docs/
├── flow.jpg                  # User flow diagram
├── partnership-schemes.md    # Non-technical partnership scheme documentation
```

## Design system / color codes

Defined in `tailwind.config.js` under `theme.extend.colors.grab`:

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

Scores are generated client-side based on attendee count (see `assignPotential` in `App.jsx`).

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

- All components are function components with hooks
- No TypeScript — plain `.jsx` files
- Styling is Tailwind utility classes inline, no CSS modules or styled-components
- Icons are inline SVGs, not from an icon library
- No comments unless explaining a non-obvious "why"
- `useCallback` is used for event handlers passed as props
- Form state uses a single `useState` object updated via a generic `update(field, value)` helper
- The `Ticket` component system (`Ticket`, `TicketHeader`, `TicketSection`, `TicketField`, `TicketTear`) is the standard card pattern — use it for any summary/review UI

## What is NOT built yet

- No backend / API — all data is in-memory React state
- No authentication or user accounts
- No real file upload — files are captured client-side only (name + size)
- No PDF parsing — the form collects only the document file reference and contact info
- No database or persistence — refreshing the page resets everything
- No routing library — view state is a string
