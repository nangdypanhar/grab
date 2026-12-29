# REST contract and workflow

[Master plan](A1-master-plan.md) · [Physical schema](schema.md)

This is the proposed contract for the implementation agents. Start from [the existing handoff](../backend-integration-handoff.md), [the shared client](../../frontend/src/shared/api/client.js) and the linked adapters below. Paths are relative to `/api`. A **new** route or **change** requires new tests and matching OpenAPI documentation. Preserve the existing success shapes everywhere else.

## Common behavior

Use cookie authentication. Resolve the portal on the server and enforce session, workspace, role and ownership on every protected request. Reject unexpected privilege fields. Never accept a caller-supplied role, company, owner, actor, score, timestamp, approval or storage key as authority.

| HTTP response | Meaning |
| --- | --- |
| `200` or `201` | Validated JSON matching the adapter. Return raw PDF bytes only on the content route. |
| `202` | Proposed for 07B if the asynchronous browser API is adopted. |
| `204` | Successful command with no body. |
| `400`, `413`, `415` | Invalid input, excessive upload or unsupported media. |
| `401`, `403` | Missing or expired session, or a forbidden operation within an authorized scope. |
| `404` | Missing or inaccessible resource, including another company's or organizer's case, file or analysis. |
| `409` | Stale version, conflicting key or invalid transition. Provide an actionable reload message. |
| `429`, `5xx` | Rate limit or service failure. Keep details in safe server diagnostics. |

Use a plain `{ "message": "…" }` error body. Avoid disclosing another tenant's existence. Respect the client's `Idempotency-Key` on submission and case events. Scope to workspace, actor and operation, including the target proposal for case commands. On retry, reauthorize first, then resolve the original result before checking the current stage. Return the same case with a fresh role-filtered view. Reject changed payloads under the same key.

## 01 · API surface

Expose `GET /health` and the OpenAPI document at `GET /openapi.json` in development. Both are new. Preserve the existing starter route or deliberately migrate its tests and document the replacement. Keep API routing ahead of the SPA fallback.

## 02–03 · Identity, people and company configuration

[Identity adapter](../../frontend/src/features/identity/api.js) · [Session and people schemas](../../frontend/src/features/identity/schema.js)

| Method and route | Request and response |
| --- | --- |
| `GET /session` | Session DTO or JSON `null` when signed out. |
| `POST /session`, `DELETE /session` | Sign in with email and password, return session and set cookie. Sign out revokes the session and returns `204`. |
| `POST /accounts` | Organizer registration with name, org, email and password. Existing UI expects a session. Coordinate a verification-pending screen if the provider requires confirmation. |
| `PATCH /account` | Update allowed profile fields. Return refreshed session. Verify a login-email change through the identity provider. |
| `POST /password-links` | `{ email }`. Same generic acknowledgement whether an account exists or not. |
| `GET /people` | Admin-only array of staff and outstanding reviewer invites for this workspace. Use `Active`, `Invited` or `No access` for status. Set the invitation's ID as its row ID until redemption and disable access toggles on invited rows. |
| `POST /people/invitations` | Admin invites reviewer with `{ name, email }`. Return `204`. |
| `PUT /people/:accountId/access` | Admin sets `{ allowed }` for an existing staff member of this company. Return `204`. |
| **New** `GET /company`, `PATCH /company` | Read the active portal's public display fields after sign-in. Admin can edit allowed fields such as name. Provision new companies via the operator setup command in 03. |
| **New** `GET /company/config-versions`, `POST /company/config-versions` | Admin lists history or publishes a validated snapshot with `baseVersion`. Return the new version or `409` on a stale base. |
| **New** `GET /company/config` | Staff reads the current policy and catalog used by the live editor. Keep internal criteria off organizer responses. |

Session fields remain `accountId, role, name, org, email, phone`. Map an admin to the existing `reviewer` presentation role. Add `companyId` and `permissions` in live responses and update the Zod schema and JSDoc to retain them. Server policies remain authoritative. Keep demo DTOs valid. Document provider-specific verification, password reset and invitation completion routes in step 03.

## 04–05 · Files, submission and reads

[Documents adapter](../../frontend/src/features/documents/api.js) · [Proposals adapter](../../frontend/src/features/proposals/api.js) · [Schemas](../../frontend/src/features/proposals/schema.js) · [Read model](../../frontend/src/features/proposals/model.js) · [Notifications](../../frontend/src/features/notifications/api.js)

| Method and route | Request and response |
| --- | --- |
| `POST /documents` | Multipart `file`, optional `audience` has no authority. One PDF ≤ 10,000,000 bytes. Return `{ id, name, size }`. Rate limited, and one file of a person is checked at a time: `429` while it is, or while five files wait. |
| `GET /documents/:id/content` | Authorized PDF bytes with private cache policy. |
| `DELETE /documents/:id` | Owner removes an unlinked upload. Reject linked files. Return `204`. |
| `GET /proposal-draft`, `PATCH /proposal-draft` | Read nullable draft or merge partial contact and document changes. Return the stable `submissionId` and updated draft. `document: null` detaches the upload. |
| `POST /proposals` | `{ submissionId, contact: { name, org, email, phone }, document: { id, name, size } }`. Require a matching idempotency key. Return the case. |
| `GET /proposals`, `GET /proposals/:id` | Array of full visible cases or one case. Queue, search and bell depend on the complete list. Coordinate any later pagination with React. |
| `POST /proposals/:id/events` | `{ type, data }` with an idempotency key. Return the updated role-specific case. Only the commands below are enabled. |
| `GET /notifications/read`, `POST /notifications/read` | Read or mark visible event IDs via `{ ids }`. Return `{ ids, before }` scoped to company and account. `before` is a date string. |

Match [the full proposal type](../../frontend/src/features/proposals/types.js), including fields the loose schema does not require. A new submission uses the filename stem as title, `documentOnly: true`, `date: ''`, no invented facts, PDF version 1 and ordered events. Include `currentDocument`, `versions`, `offer: null`, `offers: []` and empty or null discussion and task fields. Use ISO timestamps. Reviewer reads start with pending analysis, a null score and no pending approval. Organizer DTOs must omit private fields **and** private events, including nested evidence and approvals.

## 05–06 · Allowed transitions

| Command | Actor and allowed stage | Payload | Result |
| --- | --- | --- | --- |
| `sent` | Created by submission service | Linked PDF ID | `new` |
| `assign` | Staff, any case stage | `{}` | Assign to self, internal only. Stage unchanged. |
| `offer` | Staff, `new`, `changes` or `offer` | `{ terms, expectedStageSeq }` | Publish an immutable new version and enter `offer`. |
| `changes` | Owner, `offer` | `{ offerId, text }` | `changes`. The previous version is no longer actionable. |
| `accepted` | Owner, `offer` | `{ offerId }` | `accepted` |
| `declined` | Owner, `offer` | `{ offerId, text }` | `declined`. Text may be empty. |
| `declined` | Staff, `new` or `changes` | `{ reasons, text }` | `declined`. Keep internal reason codes private and expose the intended message. |
| `analysis` | Worker completion only | Stored run reference | Internal result, stage unchanged. |

**Change for live sends.** Add `expectedStageSeq` to the live offer command using the sequence of the latest stage-changing event when terms were reviewed. Update the frontend validator so it survives parsing. Reject a stale send under the proposal lock. Assignment and analysis are independent of stage. All organizer responses must match the currently actionable sent offer ID. Terminal cases accept no new commercial decision. Block unsupported events, including browser-authored analysis or simulated approval.

## 06 · Offer editing

[Offer adapter](../../frontend/src/features/offers/api.js) · [Offer model](../../frontend/src/features/offers/model.js)

`GET` and `PUT /proposals/:id/offer-draft` read and save the suggested draft. `?kind=own` selects the manual draft. `DELETE` clears both draft kinds. Use `null` for missing reads and `204` for successful writes. A draft holds `parts` keyed by product with `{ value, terms }`, `duties` and `note`. On send, recompute `total`, validate the configuration and add immutable `id`, `version` and `at` to the published offer DTO.

## 07 · Background analysis

**Proposed only.** The external AI API and provider are undecided. Step 07A tests internal services with synthetic data. Do not publish the following routes, list them as implemented in OpenAPI or call them from live React during 07A. They describe a possible NestJS-to-browser contract for 07B. The external provider can have a different interface.

[Analysis adapter](../../frontend/src/features/analysis/api.js) · [Analysis schemas](../../frontend/src/features/analysis/schema.js) · [Current two-write screen](../../frontend/src/app/screens/AnalysisScreen.jsx)

| Method and route | Live contract |
| --- | --- |
| **Change** `POST /proposals/:id/analyses` | `{ documentVersion }`. Return `202` with `{ analysisId, status }` for the new or matching active run. |
| **New** `GET /analyses/:id/status` | `{ analysisId, status, score, stale }`. Status is `queued`, `running`, `succeeded` or `failed`. Add a safe error code for failure. |
| `GET /analyses/:id` | Completed structured result for an authorized reviewer. Retain the existing result shape for Grab and extend its schema for versioned criteria. Return `409` when a result is unavailable. |

Expose `activeRunId` on the reviewer analysis state to resume polling after reload. The worker writes one completion event. Live React stops posting its own `analysis` event. Preserve the original mock path. A completed run with no score maps to `missing` and a valid zero maps to `scored`. Keep job failure separate from an absent score.
