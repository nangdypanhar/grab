# Grab Partner backend · A1 master plan

**Start here.** This is the implementation order and handoff record for the backend foundation. Steps 01–06, 07A and 08 are implemented and verified locally (2026-12-27); 07B is undecided. See the [handoff record](#handoff-record). Paths in the guides start at the `grab/` repository root.

## What success looks like

An organizer signs in, uploads one PDF and submits it to Grab. A Grab reviewer signs in separately, opens exactly that PDF and sends a manual in-kind offer. The organizer accepts that version. Both accounts still see the same decision after reload. A second organizer and a reviewer from the fictional company cannot access the case or its files, even with the IDs.

**Prove this in step 06 with AI disabled.** Step 07A gives the AI team a locally testable integration boundary. Step 08 proves the foundation can be set up again from an empty development database. No external AI API decision is required for these milestones.

## Existing backend and prototype target

These observations describe the checkout **before** implementation (2026-12-27). The current state is in the [handoff record](#handoff-record).

| Area | Current checkout | Plan |
| --- | --- | --- |
| PostgreSQL | The ignored `backend/.env` selects an existing Supabase project via the shared [session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) on port 5432. [TypeORM settings](../../backend/src/database/database.options.ts) and [the migration CLI](../../backend/src/database/data-source.ts) share that configuration. | Reuse Supabase Postgres for shared development. Keep Docker Postgres 17 on host port 5433 for isolated tests. Keep TypeORM migrations scoped to application tables. |
| Private PDFs | The same project's S3 endpoint, region, bucket setting and access key ID are populated. `S3_SECRET_ACCESS_KEY` is absent locally. Bucket existence and privacy are unverified. | Prefer private Supabase Storage for the hosted prototype. Use a private directory or dedicated Docker volume for local testing. See [04 · Storage decision](04-private-documents.md#storage-decision). |
| Sign-in | No Supabase Auth integration or working session module is present. | Decide the identity provider separately in 02. The existing database and storage settings do not settle this choice. |
| Application | [AppModule](../../backend/src/app.module.ts) wires config, TypeORM and Observe. The starter controller remains. There are no business entities or migrations yet. [Compose](../../backend/docker-compose.yml) currently runs only PostgreSQL. | Keep the existing NestJS modular monolith and React/Vite JavaScript frontend. A containerized API and worker are proposed deployment options. |
| AI | No external AI API, provider, model, OCR tool, payload or draft-generation capability is confirmed. | Keep real processing disabled. Implement only the [07A internal interfaces and test worker](07-evaluation-worker.md). Treat 07B as a future integration decision. |

### Proposed data flow

```mermaid
flowchart LR
  UI["Organizer or reviewer in React"] -->|"HTTPS /api"| API["NestJS API"]
  API -->|"Scoped metadata and history"| DB[("Supabase Postgres")]
  API -->|"Authorized PDF stream"| Files[("Private Supabase Storage")]
  Worker["Future hosted worker"] -.->|"Claim and finish runs when enabled"| DB
  Worker -.->|"Authorized files when enabled"| Files
  Worker -.->|"Future integration only"| AI["AI API to be decided"]
```

Solid arrows show the proposed manual workflow. Dashed arrows show future hosted processing. The 07A test worker uses isolated Postgres and local synthetic files. The BroThi architecture sketch also shows Redis and BullMQ, a shared Docker PDF volume, Realtime discussion and a named AI provider. Use the volume for local development if useful. Start with PostgreSQL jobs for the prototype, and keep Redis and BullMQ as an optional later queue choice. Discussion remains deferred. The AI box is a placeholder.

## Assign work

Give the implementing agent this prompt, changing the step number as needed.

> Read `docs/backend-plan/A1-master-plan.md`, the linked schema and API contract, and the guide for step 01. Inspect the current checkout and the prerequisite evidence first. Implement the selected step, including its tests, migration work where applicable, and documentation. Preserve unrelated changes. Record the outcome in the master plan with paths, commands, results and unresolved decisions. Stop at the step boundary and name the next eligible step.

| Step | Deliverable | Requires | State |
| --- | --- | --- | --- |
| [01 · API baseline](01-api-baseline.md) | Shared HTTP setup, validation, OpenAPI and live routing | Current checkout | Verified |
| [02 · Identity and tenant isolation](02-identity-and-tenancy.md) | Real sessions, scoped access, two seeded workspaces | 01 | Verified |
| [03 · Companies and policies](03-companies-and-policies.md) | Membership administration, invitations, versioned configuration | 02 | Verified |
| [04 · Private documents](04-private-documents.md) | PDF upload, owner preview and safe cleanup | 02 | Verified locally, hosted bucket pending |
| [05 · Proposals and events](05-proposals-and-events.md) | Draft, submit, queue, PDF handoff, assignment and bell | 03, 04 | Verified |
| [06 · Offers and decisions](06-offers-and-decisions.md) | Immutable revisions, exact-version responses, first live proof | 05 | Verified |
| [07 · Evaluation worker](07-evaluation-worker.md) | 07A internal interfaces, durable jobs and synthetic tests. 07B external integration deferred | 05, 06 for offer integration | 07A verified, 07B unconfirmed |
| [08 · End-to-end verification](08-verification-and-handoff.md) | Reproducible setup, isolation tests and handoff evidence | 01–06 and 07A | Verified locally |

Follow numerical order by default. The storage work in 04 can proceed while 03 is underway. Coordinate changes to the shared app module, lockfiles and migrations. Generate migrations in sequence against the latest integrated schema. If another task is already in progress, use the recorded handoff to avoid overwriting it.

## Shared design

- [Physical schema and ownership](schema.md) defines table boundaries, migration order, constraints, access rules and transaction ownership.
- [REST contract and workflow](api-contract.md) defines the paths, payloads, transitions and deliberate changes to the live frontend.
- [Original backend handoff](../backend-integration-handoff.md) describes the existing UI and first milestone. This plan narrows its scope for this phase. Use the actual adapters and schemas to resolve payload details. Document any deliberate difference in the contract and test both sides together.
- Read [repository conventions](../../agent.md), [backend instructions](../../backend/AGENTS.md) and the [frontend architecture](../frontend-architecture.md) before working in their respective areas. Include the original handoff when transferring the plans to another checkout.

Use one NestJS 12 application with feature modules under `backend/src/` and a separately runnable worker in the same project. Controllers validate transport input, services enforce business rules, repositories use TypeORM and PostgreSQL 17. Keep TypeScript ESM imports ending in `.js`. Keep the existing React/Vite app, JavaScript, TanStack Query, Zod and feature boundaries. Preserve the complete mock demo.

**Deferred work** includes discussion, clarification rounds, answer drafts, private notes, messages, chat APIs, Supabase Realtime for chat, subscriptions, billing, the sponsorship marketplace and post-partnership execution such as signing, payments, fulfillment and checklists. Retain the proposal ID and ordered history so a later discussion module can link through additive migrations. An offer change request is a decision on one offer version. It does not open a conversation.

## Decisions and working assumptions

The repository and brief establish multi-tenancy, the first Grab workspace, a fictional second workspace, private PDFs, versioned policies and separate AI implementation. The following choices are proposals. Record any product answer here and update affected guides before relying on a changed assumption.

| Decision | Working default | When it matters |
| --- | --- | --- |
| Organizer identity | One global account can submit separately to multiple companies. Each portal shows only its own cases. | 02, 05 |
| Portal selection | Resolve one workspace from a trusted server-side portal mapping. Use Grab for the existing development portal and a second configured origin for tests. No workspace switcher needed. | 02 |
| Auth | Taken for the prototype: passwords in the application's own tables (scrypt) behind an `AuthProvider` interface, with Nest sessions. Supabase Auth can replace the provider later. | 02 |
| Storage | Reuse the configured Supabase S3 endpoint for the hosted prototype once the key pair and bucket privacy are verified. Keep separate storage for local tests. | 04 |
| Administration | Company admins inherit review rights. Only admins manage staff and configuration. Keep the existing reviewer routes for both. | 02, 03 |
| Configurability | Version criteria, weights, products, duties and approval rules per company. Start with the Grab UI and an API for configuration. A separately branded second frontend is outside this phase. | 03, 06, 07 |
| Cash and approvals | Demo thresholds are examples. Allow eligible manual in-kind sends. Block sends requiring unconfirmed approval. Agree on the real approver, policy and UI before enabling them. | 06 |
| AI integration | Teammates have yet to confirm the API. Keep AI SDKs, AI credentials, external inference calls and live AI controls out of the foundation. No proposal data leaves for AI processing. | 07A now, 07B later |

## Rules for every implementation step

1. Run `git status --short --branch` and inspect the actual feature files. Keep user edits. The initial review found a starter API, an empty migrations directory and an existing handoff outside the tracked files. Recheck the checkout.
2. Use `backend/` and `frontend/` as separate npm projects. Check `.tool-versions`, package manifests and lockfiles. Keep existing scripts. Clearly label any script or environment key introduced by a step.
3. For **each entity change**, follow [the migration workflow](../../agent.md#backend-database-and-migrations) and the [schema checklist](schema.md#change-the-schema-safely). Apply and verify the migration in the same task. Keep `synchronize` off. Stop before destructive SQL or an unauthorized change to a deployed or real-data database.
4. Include validation, error cases, authorization, OpenAPI examples, focused tests and setup notes with each endpoint. Use a dedicated development or test database for integration fixtures. Never run fixture resets against a shared database.
5. Run the relevant checks from [08 · Command reference](08-verification-and-handoff.md#command-reference) at each step. A passing mock test cannot establish that an API works. Record skipped checks honestly.
6. When an external credential or product decision is missing, complete independent work, document the exact dependency and distinguish local evidence from hosted verification. Keep unavailable live actions out of the UI. Never fall back to browser fixtures after an API failure.

## Handoff record

Update one row above to `In progress`, `Blocked` or `Verified` as the work advances. Append a short entry below using this format. Mark a step verified when its exit checks pass. Include any outstanding hosted checks separately.

```text
Step and date |
Changed files and interfaces |
Migration names and migration:show result, or none |
Tests and live evidence |
Decisions, remaining limits or exact blocker |
Next eligible step |
```

### 2026-12-27 · common to all steps

- **Checkout:** branch `refactor/refactor-code-base`. Nothing is committed. The user's own change in the root `README.md` is kept.
- **Tools:** Node 24.22.0, npm 11.21.1, PostgreSQL 17 (Docker on port 5433). `.tool-versions` asks for Node 26.0.0, which was not used.
- **Ports:** API 3001 with `.env.example` (3000 without `PORT`), live browser suite 3101 and 4175. API at `/api/v1`, description at `/api/v1/openapi.json` outside production.
- **Baseline before changes:** backend build, lint, unit 1/1, e2e 1/1. Frontend after `npm ci`: lint, unit 20/20, build, mock browser 23/23.
- **Final results:** backend build, lint, unit 10/10, e2e 48/48 (also in shuffled file order). Frontend lint and import boundaries, unit 21/21, build, mock browser 23/23, live browser 4/4.
- **Clean setup:** a copy without `node_modules` and `.env` installed, built, migrated an empty database, seeded, passed unit and e2e tests and answered a sign-in. Run it from a short folder path on Windows: in a very long one the nested `npm run` overflows `PATH`.
- **Database:** `migration:show` on the Supabase development database lists all six migrations as applied. It was empty before. 16 tables, all with row level security, no grants to `anon` or `authenticated`, and the connection can switch to `grab_api` and `grab_worker`. It holds no companies or accounts, and the API has not been run against it.
- **Existing problem:** `npm audit` in `backend/` reports 5 findings (2 low, 1 moderate, 2 high). The offered fix breaks `@nestjs/mau`.

### Step 01

```text
Step and date | 01 API baseline · 2026-12-27
Changed files and interfaces | backend/src/app.setup.ts, main.ts, common/, config/; frontend/vite.config.js (/api proxy, API_PROXY_TARGET). GET /api/v1/health, errors as { message }, OpenAPI outside production.
Migration names and migration:show result, or none | none
Tests and live evidence | test/app.e2e-spec.ts, exit-checks.e2e-spec.ts (error shape, OpenAPI routes snapshot, no credentials); live suite: health and unknown path through the proxy return JSON; mock suite runs without Nest.
Decisions, remaining limits or exact blocker | GET / moved to /api/v1 with the rest. No production /api routing: no target exists. NestJS Observe is not linked (npx @nestjs/observe link).
Next eligible step | 02
```

### Step 02

```text
Step and date | 02 Identity and tenant isolation · 2026-12-27
Changed files and interfaces | backend/src/identity/, database/ (Db.as, Db.anonymous); /session, /accounts, /account; frontend/src/features/identity/. Seeded aliases are listed in backend/README.md.
Migration names and migration:show result, or none | CreateIdentity1798372795687 · applied
Tests and live evidence | identity, database and exit-checks e2e: expired, revoked and wrong-portal sessions, profile cannot change role or company, isolation with the restricted login on reused connections, second seed changes nothing.
Decisions, remaining limits or exact blocker | Local password provider behind AuthProvider. Session revocation lives in the sessions service, not in the provider. Guards decide by role; permissions are reported in the session view. Registration does not verify the email.
Next eligible step | 03, 04
```

### Step 03

```text
Step and date | 03 Companies and policies · 2026-12-27
Changed files and interfaces | backend/src/companies/, memberships/, company-config/, cli/ (seed, provision, staff:role, db:logins); /company, /company/config, /company/config-versions, /people, /people/invitations, /invitations/accept, /password-links, /password-resets; frontend link screens. Link lifetimes and configuration examples are in backend/README.md.
Migration names and migration:show result, or none | CreateManagementAndPolicy1798372944265 · applied
Tests and live evidence | identity and exit-checks e2e, including concurrent publication and two administrators removing each other; live suite: invitation and password reset through the local outbox.
Decisions, remaining limits or exact blocker | Production sends no mail. Provisioning an account that was never staff removes its password and sessions, so in production its owner is locked out until mail works.
Next eligible step | 05
```

### Step 04

```text
Step and date | 04 Private documents · 2026-12-27
Changed files and interfaces | backend/src/documents/ (upload, content, delete, cleanup, PDF check); interface for attaching: DocumentsService.lockEligible(em, actor, id).
Migration names and migration:show result, or none | CreateDocuments1798373049880 · applied
Tests and live evidence | Local disk adapter: journey, exit-checks and pdf-check tests (size limit, forged type, unsafe name, forged audience, other accounts, restart, forced failures, compressed bomb, race with submit).
Decisions, remaining limits or exact blocker | Hosted verification pending: S3_SECRET_ACCESS_KEY is absent, so the S3 adapter and bucket privacy are untested. Procedure in backend/README.md. PDFs are checked one at a time in one process.
Next eligible step | 05
```

### Step 05

```text
Step and date | 05 Proposals and events · 2026-12-27
Changed files and interfaces | backend/src/proposals/, notifications/; /proposal-draft, /proposals, /proposals/:id/events, /notifications/read. Command entry point for 06 and 07: CommandsService in proposals/commands.service.ts, a registry keyed by actor and event type.
Migration names and migration:show result, or none | CreateProposals1798373174695 · applied
Tests and live evidence | journey and exit-checks e2e; live suite: draft survives reload, one case on double click, reviewer downloads identical bytes, assignment, search after reload, other organizer and Riverlight get 404.
Decisions, remaining limits or exact blocker | Screens for discussion, analysis and help stay demo only.
Next eligible step | 06
```

### Step 06

```text
Step and date | 06 Offers and decisions · 2026-12-27
Changed files and interfaces | backend/src/offers/; offer drafts and the offer, changes, accepted and declined commands; frontend/src/features/offers/ and tests/live/.
Migration names and migration:show result, or none | CreateOffers1798373269679 · applied
Tests and live evidence | Live suite with no AI credentials, synthetic data in local grab_live: Lantern Walk GP-1041, case ea35501b-6518-47f2-9f30-3e2201348538, offer 260a2623-24f2-4f46-a793-7709260b0e8c v1 accepted, still accepted after reload for both accounts. Night Market GP-1042, case 35205023-1ed5-4d89-872d-efc4e347ee81, v1 ccf309a9-f779-4239-b7ed-9f68e6d8422e with changes requested, v2 aeb558f5-ee48-4c06-812e-81d909189fd1 accepted. Conflicts and refusals in journey and exit-checks e2e.
Decisions, remaining limits or exact blocker | Cash approver unnamed: policy.cash.sendsEnabled is false and cash cannot be sent. The offer letter and headings say "Grab" for every company.
Next eligible step | 07A
```

### Step 07

```text
Step and date | 07A Evaluation worker · 2026-12-27. 07B not started.
Changed files and interfaces | backend/src/evaluation/ (five interfaces, queue, worker), worker.ts. Start: npm run worker with WORKER_COMPANY_IDS and DATABASE_WORKER_URL. Synthetic contract examples: evaluation/examples.ts.
Migration names and migration:show result, or none | CreateEvaluation1798373424427 · applied
Tests and live evidence | evaluation.e2e-spec.ts and validate.spec.ts with deterministic adapters on an isolated database; the worker ran locally on its restricted login. The manual journey queues no run.
Decisions, remaining limits or exact blocker | 07B undecided: no provider, model or payload is confirmed. The shipped adapters answer "unavailable"; analysis routes are not built.
Next eligible step | 08
```

### Step 08

```text
Step and date | 08 End-to-end verification · 2026-12-27
Changed files and interfaces | backend/README.md, .env.example, root README.md, agent.md, test suites of both projects.
Migration names and migration:show result, or none | The six above · all applied. Reverting the last three on a local database and running them again kept the companies, accounts, memberships and configuration. migration:generate finds no drift.
Tests and live evidence | Results and clean setup above.
Decisions, remaining limits or exact blocker | Open before any deployment (backend/README.md): database certificate check, restricted logins, hosted bucket proof, mail provider, email verification, worker supervision, /api routing, cash approver. Migrations are forward only in practice. Local tests are not proof of production readiness.
Next eligible step | None until 07B is decided or a deployment target is chosen.
```
