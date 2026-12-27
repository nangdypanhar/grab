# Grab Partnership frontend migration handoff

Implement the redesign in `grab/frontend/` using the project's React + Vite stack and JavaScript/JSX. Port the approved `grab/design-prototype-v2/` experience into the existing React application. Deliver one frontend application and one static deployment for both roles. Use the approved prototype to settle design and interaction questions. Reuse the existing React primitives and business rules where they fit the approved flow.

Paths in this handoff are relative to the repository at `C:/Users/Dell/Documents/IdeationChallenge/grab`. Read [agent.md](../agent.md) for repository conventions. The current frontend source uses Vite and keeps demo records in React state. `backend/src/app.controller.ts` has a starter endpoint only. The migrated frontend must run a complete local demo on its own. Treat production identity, storage, AI, and workflow endpoints as future integrations. The implementation target is `frontend/`, along with updates to the frontend setup instructions.

**Check the manifests before installing.** The working `frontend/package.json` and lockfile contained preliminary Next.js edits when this handoff was revised. The source still has Vite's `index.html`, `vite.config.js`, and `src/main.jsx` entry. Review the existing manifest diff, use the committed Vite package configuration as the baseline, and reconcile it with dependencies used by the redesign. Preserve unrelated edits and regenerate the lockfile from the resulting Vite package configuration.

## Read the approved prototype first

Open the live top-level prototype and exercise both roles before editing. Start with [index.html](../design-prototype-v2/index.html) for the demo walkthrough and [components.html](../design-prototype-v2/components.html) for the approved component states. Use [styles.css](../design-prototype-v2/styles.css) for layout, tokens, and breakpoints, [data.js](../design-prototype-v2/data.js) for fixtures and lifecycle rules, and [app.js](../design-prototype-v2/app.js) for cross-page interactions. The live pages take precedence over the saved screenshots and `round-1/`. Capture fresh reference screenshots at matching viewports for comparison.

| Approved pages | Route and feature ownership |
| --- | --- |
| `index.html`, `sign-in.html` | Demo entry and sign-in at `/` and `/sign-in`. Identity owns session behavior, and the app composes the demo role chooser. |
| `organizer.html`, `new-proposal.html`, `sent.html`, `proposal.html` | `/organizer/proposals`, `/organizer/proposals/new`, and a proposal detail route with a confirmation view. Proposals owns intake, history, and organizer status. Documents supplies upload and preview. |
| `reviewer.html`, `proposals.html`, `summary.html`, `decline.html` | `/reviewer`, `/reviewer/proposals`, and reviewer proposal detail with a decline action. Proposals owns overview, queue, filters, sorting, assignment, and decision state. |
| `analysis.html` | Reviewer proposal `analysis` route. Analysis owns the recommendation, score, sub-tabs, and evidence selections. Documents supplies the page viewer. |
| `offer.html`, `review-offer.html` | Organizer and reviewer proposal `offer` routes. Offers owns draft editing, term totals, review, letter preview and print, and organizer response UI. |
| `discussion.html`, `review-discussion.html` | Organizer and reviewer proposal `discussion` routes. Discussion owns the thread, clarification UI, replies, and reviewer notes. |
| `account.html`, `review-account.html`, `people.html` | Role-specific account routes and `/reviewer/people`. Identity owns account settings and the demo access-management UI. |
| `help.html`, `how-it-works.html`, `components.html` | Port help and how-it-works content in the appropriate role shell. Use the component reference for verification. A component showcase belongs with demo tooling if retained. |

Define these routes in a client-side route table under `src/app/`. Use React Router for replacing the current `view` state navigation. Keep proposal URLs stable by ID and use links for navigable pages. Configure the static host's SPA fallback to `index.html` so detail pages open directly and survive refresh. Use URL state for shareable queue filters where practical. Keep the approved labels and navigation hierarchy for each role.

## Approved design and behavior

- **Portal shell and components.** Retain the evergreen sidebar, mint active state, workload badge, compact reviewer rail and mobile navigation, top search and notifications, calendar date tiles, compact dashboard cards, subtle surface shadows, and ticket-style layouts. Carry over the Grab lockup, local Inter font, favicon, and relevant asset attribution. Recreate the visuals in React components with scoped feature styling and shared tokens. Match the approved layouts and spacing at mobile and desktop sizes.
- **New proposal.** Keep the original page header, left form card, and right live **Your proposal** ticket on desktop. Stack them below 1024 px. The form contains name, organization, email, phone, and one PDF up to 10 MB. Contacts can prefill from the account and remain editable. Preview edits and the chosen filename immediately. Provide choose, drop, replace, remove, inline validation, and direct **Send proposal** with a confirmation. Use the filename stem as a provisional title. Leave event facts, dates, and scores absent until there is evidence for them.
- **Reviewer queue.** Preserve status counts and filters, search, sort, **Only mine**, waiting time, and reviewer assignment. Use one proposal ID across organizer and reviewer screens. Keep workflow labels and who acts next aligned with the record. Display pending, missing, and stale analysis distinctly from scored results. Zero is a valid score.
- **AI analysis.** Lead with the recommendation and overall score. Keep the PDF alongside on wide desktop and collapsible inline on narrower screens. Present **Score breakdown**, **Risks**, and **Suggested offer** as sub-tabs below the hero. Default to the score breakdown with a full-width 2×2 criterion grid where space allows. Show one criterion’s evidence on demand and preserve its selection across sub-tab changes. Wire evidence to the relevant PDF version and page. Retain the four criteria and weights from `data.js` and the semantic bands everywhere they appear. Low 0–39 is red, Fair 40–59 amber, Good 60–79 green, and Excellent 80–100 deep green or mint on dark. Normalize criterion points by the criterion maximum for band colors. Pair color with a text label or score, and keep the striped **No score** gauge.
- **Discussion and decisions.** Keep a single shared thread, with separate reviewer-only notes. Asking for clarification hands the turn to the organizer. A reply or request for offer changes puts it back in Grab’s queue. Regular chat leaves the stage as it was. Persist real PDF bytes for revised documents and retain older versions. `discussion.html` currently records just the replacement filename, so use the same file workflow as initial submission for this path. Relevant new evidence should mark the existing analysis stale and give the reviewer a rerun action.
- **Offers.** Keep editable AI suggestions, manual drafts, totals, organizer obligations, send confirmation, print, and accept/request-changes/decline. Use the v2 approval rules for the demo and label leadership approval as simulated. Evaluate the actual outgoing terms. Offer cash tiers and visual score bands have their own thresholds. Store each sent offer as a versioned snapshot so the response refers to the terms the organizer saw. Preserve the accepted state and the sample checklist where it appears in the demo. Agreement, payment, and promo-code fulfillment are future workflow decisions.

## Required architecture

Use a feature-sliced modular monolith with these cross-layer import rules. External dependencies can be used where needed.

| Layer | Owns | May import lower layers |
| --- | --- | --- |
| `src/app/` | Client-side route definitions, layouts, providers, and screen composition | `features/`, `shared/` |
| `src/features/` | Feature screens, hooks, business behavior, and data access | `shared/` |
| `src/shared/` | Generic UI, API client, shared technical types, storage primitives, utilities, and tokens | External packages |

Each feature owns its internals. App code consumes only its `index.js` public exports. Use app-level composition and pass data, slots, or action callbacks when a screen needs several features. For example, the analysis route composes the Analysis panel with the Documents viewer, and the proposal intake route pairs the Proposals screen with the Documents upload hook. Add an automated import-boundary check that catches sibling-feature imports and deep imports from `app/` through relative paths and aliases.

```text
src/
  app/
  features/
    identity/
    proposals/
    documents/
    analysis/
    offers/
    discussion/
    notifications/
  shared/
    api/
    ui/
    lib/
    styles/

# Typical data-backed feature
features/proposals/
  components/
  hooks/
  api.js
  mock.js
  types.js       # JSDoc data contracts where needed
  index.js
```

```text
Screen → feature hook → feature api.js → shared API client → Backend
                                     ↘ feature mock.js
```

- Use `api.js` as the only mock-versus-live decision point in each feature. Let API adapters handle transport and validated request/response contracts. Hooks handle caching, loading, errors, retries where appropriate, and invalidation. Components call hooks or receive data and callbacks. Give each data action one documented entry point for both modes. A live API failure should surface as an error in live mode.
- Use one proposal lifecycle and one history per proposal. In demo mode, keep the canonical case timeline in Proposals. Compose its public commands into the offer and discussion screens from `app/`. An action such as sending an offer commits one case event with the sent terms, actor, and timestamp. Derive the thread entry, status, and next action from that committed event. Use the same pattern for a clarification request, reply, or offer response. Keep feature-specific drafts and presentation logic in their respective features and invalidate affected case, queue, and notification reads on success.
- Persist demo records in a versioned browser store and PDFs as binary data in IndexedDB. Keep browser APIs in adapters and load persisted state when the app starts. Seed fixtures once. Use stable IDs for proposals, documents, and offer versions. Verify the referenced PDF exists before submitting, preserve recoverable form values on failure, and prevent double-clicks or retries from duplicating a case or sending two offers. When replacing a draft attachment, keep the previous file until the replacement is saved.
- Keep identity and proposal contact distinct. The session account owns the proposal, and the submitted contact tells Grab whom to reach. Apply organizer ownership and reviewer access throughout the demo routes and adapters. Exclude internal notes, unpublished offers, and private analysis from organizer-facing results. Use clearly labeled demo sign-in and role switching. Production access must come from a verified session and backend authorization for proposals, files, and actions. Keep simulated sign-in, approval, and sample AI in the demo path.

## Reuse from the current React app

| Inspect in `frontend/src/` | Retain where it fits v2 |
| --- | --- |
| `components/shared/{GrabLogo,Ticket,NotificationBell,Toast,DocumentList}.jsx` and `components/ui/button.jsx` | Reuse accessible primitives, role-aware feedback, and interaction patterns. Restyle with v2 tokens and wire the PDF preview to actual bytes or clearly labeled sample content. |
| `data/{ticketFormat,discussion,scoring,partnershipSchemes}.js` and [partnership-schemes.md](partnership-schemes.md) | Reuse compatible formatting, unread tracking, criteria, and offer rules. Resolve older labels, band thresholds, and policies against the approved v2 files. Keep each rule defined once within its owning feature. |
| `components/admin/AdminReview.jsx` and `components/shared/{RichTextEditor,RichText}.jsx` | Recover useful draft, print, and preview behavior. Use structured terms and text for the approved editor. Retain a rich-text dependency only if a migrated interaction requires it, with safe rendering of user-provided content. |
| `App.jsx`, `components/organizer/EventForm.jsx`, and `EventStatus.jsx` | Check existing interactions for useful behavior. Implement routed screens and focused feature state, using the v2 one-page intake and status flows as the reference. |

Use the current version-controlled app as the recovery point during the cutover. Keep Vite's entry point and build pipeline. Port in vertical slices, then remove displaced components and unused dependencies after their replacements pass verification. Keep `design-prototype-v2/` available for comparison and include its local path in the implementation handoff. At inspection it was untracked, so an agent working from another checkout needs the actual prototype folder and assets to implement this accurately.

## Implementation order and definition of done

1. **Shell and baseline.** Inventory states and capture the live prototype. Bring the Vite package scripts and lockfile into sync with the Vite entry point. Set up the client-side routes, role layouts, feature boundaries, and v2 tokens in `frontend/`.
2. **Working proposal flow.** Ship demo identity, intake, document storage, organizer dashboard and detail, reviewer queue, and reviewer summary. Verify the same uploaded record and PDF appear on both sides after refresh.
3. **Review and negotiation.** Complete analysis with its PDF evidence and sub-tabs, clarification, stale analysis, draft and manual offers, versioned responses, decline, and notifications. Port account, people, and help routes and remaining screen states.
4. **Parity and cleanup.** Exercise the walkthrough and visual comparisons before cleaning up old frontend code. Update frontend run instructions, include a lockfile, and document mock configuration and any deferred integration points.

### Acceptance checks

- A clean install, `npm run dev`, `npm run build`, and `npm run lint` work from `frontend/`. Verify the built app with `npm run preview`, including a direct link to a proposal. Run the focused browser checks and report their results and commands.
- Compare fresh screenshots at roughly 390, 1024, and 1440 px. Also check 320 px for horizontal overflow. Cover the dashboards, intake, analysis with evidence open, offer confirmation, and representative empty/error states. Check keyboard navigation, tab arrow keys, visible focus, dialog return focus, mobile PDF expansion, reduced motion, and print layout.
- Submit with a real test PDF, exercise invalid type or oversize errors, and confirm the PDF downloads with matching bytes from both roles after reload. Use a new submission to verify the missing-date and no-score cases. Refresh direct links and verify that queue filtering and navigation behave predictably.
- Use **Riverside Music Weekend** for clarification → reply → stale analysis → rerun → offer → acceptance. Exercise a revised offer and the decline branch as well. Use **Tech Startup Summit** for the 65-point analysis and criterion evidence, and an above-limit draft to verify pending approval. Check a scored zero independently from a missing score.
- Verify that an organizer sees their own cases, and that unpublished offers and internal notes stay in reviewer views. Confirm each workflow action updates the relevant screen, thread, and queue exactly once. Run the import-boundary check on the final tree.
- Deliver the routed, interactive frontend in `frontend/`, a short migration summary, and a record of any remaining differences from the prototype or unverified behavior.
