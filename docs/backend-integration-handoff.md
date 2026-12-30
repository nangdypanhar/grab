# Grab Partnership backend integration handoff

Build the API for the redesigned Grab Partnership frontend in `grab/backend/`. The React + Vite app in `grab/frontend/` already has the organizer and Grab reviewer screens, browser demo data, and live API adapters. The NestJS backend currently exposes a starter endpoint. The first live milestone is **an organizer submits one PDF, a Grab reviewer opens the same proposal and sends a manual offer, and the organizer accepts that exact offer version**. Use separate signed-in accounts to prove the handoff.

The current integration contract lives in [Frontend architecture](frontend-architecture.md), each feature’s `api.js`, and the adjacent schemas and types. The [frontend migration report](frontend-migration.md) records which flows were verified in mock mode. Use the current React implementation to resolve payload and behavior details.

## What the frontend does

| Feature | Organizer | Grab reviewer | Backend responsibility |
| --- | --- | --- | --- |
| Identity | Sign in, create an organizer account, edit profile, request a password link | Sign in, edit profile, view and manage access from People | Verify the session and resolve account, role, and permissions on the server. Treat reviewer provisioning as an internal action. |
| Proposals | Submit name, organization, email, phone, and one PDF. See a confirmation, status, and next step | See the overview and queue, filter and sort, assign to self, read the case, or decline | Own one proposal ID, a display reference such as `GP-1041`, contact snapshot, stage, and actor history. Queue and dashboard derive from the proposal reads. |
| Documents | Upload, replace, preview, and download a PDF. Attach an updated file when replying | Preview versions and download permitted attachments | Store original bytes privately, track ownership and version, and authorize each access. |
| AI analysis | Provide missing information through discussion | See the recommendation, score breakdown, risks, evidence, and suggested offer. Rerun when evidence changes | Return structured results tied to a PDF version and a snapshot of the evidence. Keep analysis internal. |
| Discussion | Reply to questions or send messages and attachments | Ask for information, send messages, and add private notes | Store communication once in the case history. A clarification request and its reply change whose turn it is. A normal message leaves the stage as it was. |
| Offers | Read or print a sent offer, accept, decline, or request changes | Edit a suggested draft or write from scratch. Review terms, request approval, and send | Check the actual outgoing terms, keep immutable sent versions, and bind each response to the active offer ID. |
| Notifications | See new questions, offers, decisions, and messages | See submissions, replies, offer responses, and messages | Store read state by signed-in account. The current bell derives its entries from visible proposal events. |

The accepted screen has a checklist with a role per item. The workflow can record acceptance and checklist updates. Agreement signing, payment, and promo-code fulfillment have separate operational decisions.

## Use the endpoint paths the frontend already calls

Paths below are relative to `VITE_API_URL`, which defaults to `/api/v1`. The adapter links contain the request methods and payloads. Keep API paths separate from the React page routes.

| Area | Methods and paths | Contract source |
| --- | --- | --- |
| Session | `GET`, `POST`, `DELETE /session` | [Identity adapter](../frontend/src/features/identity/api.js), [session schema](../frontend/src/features/identity/schema.js) |
| Accounts and people | `POST /accounts`, `POST /password-links`, `PATCH /account`, `GET /people`, `POST /people/invitations`, `PUT /people/:accountId/access` | [Identity adapter](../frontend/src/features/identity/api.js) |
| Documents | `POST /documents` with multipart `file` and optional `audience`, `GET /documents/:id/content` as PDF bytes, `DELETE /documents/:id` for draft cleanup | [Documents adapter](../frontend/src/features/documents/api.js) |
| Proposal draft | `GET`, `PATCH /proposal-draft` for the signed-in organizer | [Proposal adapter](../frontend/src/features/proposals/api.js), [draft schema](../frontend/src/features/proposals/schema.js) |
| Proposal reads and submission | `GET /proposals`, `GET /proposals/:id`, `POST /proposals` with `{ submissionId, contact, document }` | [Proposal adapter](../frontend/src/features/proposals/api.js), [proposal types](../frontend/src/features/proposals/types.js) |
| Case actions | `POST /proposals/:id/events` with `{ type, data }`, returns the updated role-filtered proposal | [Command schemas](../frontend/src/features/proposals/schema.js) |
| Answer drafts | `GET`, `PATCH`, `DELETE /proposals/:id/answer-draft`, keyed by the current question round | [Discussion adapter](../frontend/src/features/discussion/api.js) |
| Offer drafts | `GET`, `PUT`, `DELETE /proposals/:id/offer-draft`. `?kind=own` selects the manual draft for reads and saves. Delete clears both drafts. | [Offers adapter](../frontend/src/features/offers/api.js) |
| AI analysis | `POST /proposals/:id/analyses` with `{ documentVersion }`, `GET /analyses/:id` | [Analysis adapter](../frontend/src/features/analysis/api.js), [result schema](../frontend/src/features/analysis/schema.js) |
| Notification read state | `GET`, `POST /notifications/read`. POST takes `{ ids }`. Both return `{ ids, before }`. | [Notifications adapter](../frontend/src/features/notifications/api.js) |

- The [shared HTTP client](../frontend/src/shared/api/client.js) sends cookies with requests. Return the session DTO after sign-in and JSON `null` for a signed-out `GET /session`. Use `204` for a successful command that returns no data. Use `404` for a missing or inaccessible case or document. For other errors return a plain `{ "message": "..." }` body the frontend can show.
- `GET /proposals` currently expects an array of the same full case DTO used for detail reads. Search, status counts, sorting, and the bell rely on those records and events. Match this contract to get the first slice working. Pagination or compact list DTOs would require a coordinated frontend change.
- The case schema checks the basic response shape. Components also consume derived fields including `currentDocument`, `versions`, `offer`, `offers`, `answered`, `askedId`, `tasks`, and reviewer-only `analysis` and `pendingApproval`. Return stable IDs, events ordered by sequence, ISO timestamps, dates as `YYYY-MM-DD` or `''`, and empty arrays or `null` where the current read model expects them. Use explicit role-specific serializers. [Proposal types](../frontend/src/features/proposals/types.js) · [Read model](../frontend/src/features/proposals/model.js)

## Backend approach

Use one NestJS API with TypeORM and PostgreSQL. Organize it around **Identity**, **Proposals**, **Documents**, **Analysis**, **Offers**, **Discussion**, and **Notifications**. Keep the submitted-case command handler in Proposals. Other modules supply their own validation and business rules. Start with proposal metadata and an append-only case events table. Store document metadata and private storage keys separately. Keep analysis runs, drafts, and notification read state in their own records. A sent offer snapshot can live in its `offer` event until there is a real need to query those snapshots independently. Follow the repository’s migration and RLS instructions for new tables. [Backend project instructions](../backend/AGENTS.md) · [Database workflow](../agent.md#backend-database-and-migrations)

### One command writes one case event

| Event | Actor | Result |
| --- | --- | --- |
| `sent` | Organizer | Create `new`, assign the reference, attach PDF v1, and clear the draft after a successful submission. |
| `asked` | Reviewer | Move to `asked`. Organizer needs to reply. |
| `replied` | Organizer | Move to `replied`. Grab has the turn again. A linked replacement PDF receives the next version. |
| `offer` | Authorized Grab reviewer or approval workflow | Publish a new immutable offer version and move to `offer`. |
| `changes` | Organizer | Record the request against the active offer and move to `changes`. Grab can revise. |
| `accepted` or `declined` | Organizer for an offer response. Reviewer can also decline an eligible proposal. | Close the case with an auditable outcome. |
| `message`, `task` | Eligible participant | Add a conversation entry or update that role’s checklist item. Keep the current stage. |
| `note`, `assign`, `approval`, `analysis` | Authorized internal actor | Update the internal view. Keep the current stage and omit private data from organizer reads. |

For each write, get the actor from the session, validate case access and payload, and check the current stage under a transaction. Use a case-level lock or version check to prevent two competing writes from acting on the same old state. Persist one event with server time and sequence. Deduplicate `POST /proposals` and `POST /proposals/:id/events` using the incoming `Idempotency-Key`, scoped to the actor and operation. A retry of the same action returns the result with one submission or event. A stale offer response should fail with `409` and a reload message. Use the frontend’s `ALLOWED` map as the starting transition matrix and add server checks for approval, document ownership, and the current question round. [Proposal workflow model](../frontend/src/features/proposals/model.js)

### Decisions at the frontend boundary

- **Identity and files.** The signed-in account owns the proposal. Contact fields are an editable snapshot for correspondence. Store PDF bytes in private storage and return `{ id, name, size }` from upload. Match the current PDF-only limit of 10,000,000 bytes on the server. Bind uploads to their owner until a submitted case or message links them. Resolve file access from the authenticated account and the link to the case. Treat client-supplied `audience`, filename, and size as inputs to verify. Permit draft cleanup while retaining files referenced by the history. The sign-in UI can request a reset link. Coordinate token redemption and invitation completion with the frontend when implementing those flows.
- **Clarification rounds.** Answer drafts already carry `askedId`. The submitted `replied` command currently sends only answers and an optional PDF. Carry `askedId` on that command too if reviewers can replace the question round while an organizer has an older form open. That gives the server the request ID it needs to reject a stale reply. [Organizer discussion screen](../frontend/src/app/screens/OrganizerScreens.jsx)
- **Offers and approval.** Recompute totals and approval reasons from the actual outgoing terms and current case data. Confirm the demo thresholds with Grab before enabling live approvals. The current UI uses $0 below 55, $3,000 from 55, and $5,000 from 75 as cash caps, with a separate large-budget flag. An approval request freezes a pending snapshot. An authorized approver clears it for those exact terms. The **Simulate the approval** button is demo-only, so agree on the live approval actor and entry point before turning on over-limit offers. [Offer policy in the frontend](../frontend/src/features/offers/model.js)
- **Analysis.** The current UI waits for `{ analysisId, score }` from the analysis POST, then sends an `analysis` case event. For the existing contract, persist the run with its case, PDF version, and evidence sequence. When attaching the run, use the saved result and validate that it belongs to the case. Treat the browser’s copy of the score as input to verify. New evidence during or after a run can make the displayed result stale. Keep `null` for missing score and preserve a valid `0`. If analysis moves to a background job that publishes the event itself, coordinate polling and removal of the second write with the frontend. [Analysis screen](../frontend/src/app/screens/AnalysisScreen.jsx)

## Build and verify in this order

1. **Session and submission.** Stand up local organizer and reviewer accounts with real session handling. Implement the session routes, then upload, proposal draft, submit, list/detail, and read state for the bell in the shared layout. Prove the reviewer can open the organizer’s PDF and a second organizer cannot read it. Match the frontend’s `date: ''` and pending analysis state for new PDF-only cases.
2. **Manual workflow.** Implement assignment, clarification and answer drafts, public messages and private notes, offer drafts, send, changes, acceptance and decline. Prove the full path with a manual offer. Run retries and competing-action tests for duplicate submissions and overwritten offers.
3. **Analysis and live operations.** Add PDF extraction and evidence-backed analysis, then the agreed approval path and remaining account invite/reset integration. Keep reviewers able to handle proposals with missing or failed analysis. Test PDF revision → stale analysis → rerun against the new version.

For local live verification, route `/api` from Vite to NestJS and align the prefix on both sides. Set `VITE_DATA_MODE=live` and `VITE_API_URL=/api/v1` in `frontend/.env.development.local`. The switch applies to the whole frontend, so run the first integration check through the routes built in that slice. Keep mock-mode tests available for the wider UI. On deployment, route `/api` to NestJS before the SPA fallback serves `index.html`.

**First live acceptance check** — Sign in as an organizer, submit a test PDF, sign in as a reviewer, open the PDF, send an in-kind offer, and accept it as the organizer. Reload both accounts and confirm the same proposal and accepted offer version. Also verify inaccessible IDs, reviewer-only data, idempotent retries, and a stale response to a superseded offer. Use [submission tests](../frontend/tests/e2e/submission.spec.js) and [lifecycle tests](../frontend/tests/e2e/lifecycle.spec.js) as scenarios for the live API checks.
