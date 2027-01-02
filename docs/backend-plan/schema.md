# Proposed physical schema

[Master plan](A1-master-plan.md) · [REST contract](api-contract.md)

This is the target design for PostgreSQL. Each step creates only the entities it needs. The eight domain tables are `companies`, `users`, `company_memberships`, `company_config_versions`, `proposals`, `documents`, `offers` and `evaluation_runs`. The remaining records support concrete UI or infrastructure requirements.

## Conventions

- Use UUID primary keys, UTC `timestamptz` audit fields and snake_case database names. Use a date column for a known event date. The API maps missing dates to `''`. Store money as nonnegative integer USD units for the current integer-dollar UI and record `USD` with sent terms. Define an explicit conversion before adding other currencies.
- A company-owned row has a required `company_id` foreign key. Give referenced parents a unique `(company_id, id)` key. Child links use both columns. For links that must refer to the **same proposal**, include `proposal_id` too. Never rely on a JSON ID to enforce an association.
- Keep IDs, ownership, version, state, numeric scores and timestamps relational. Use validated JSONB for criteria, products, policy, contact snapshots, structured terms, evidence and event-specific fields. Exclude credentials, PDF bytes and raw provider secrets from JSON.
- Prefer restrictive deletes for historical data. Disable staff access without erasing authorship. Retain prior config versions, submitted PDFs, published offers and completed evaluations. Add indexes on foreign keys and common company-scoped list and lookup paths.

## Migration groups

The names below describe migration intent. Let TypeORM generate the timestamped filenames. A `?` means nullable. Include created and updated timestamps on mutable rows.

### 02 · Identity and tenants

| Table | Important columns | Integrity and lookup |
| --- | --- | --- |
| `companies` | `id, slug, name, status, reference_prefix` | Unique slug. Disable inactive portals. |
| `users` | `id, auth_subject, email, name, org, phone, last_active_at` | Global profile. Unique verified provider subject and normalized login email. Never use organization text for access. |
| `company_memberships` | `id, company_id, user_id, role, status` | Unique company/user. Roles `admin` and `reviewer`. Active or disabled. Index company/status. |
| `sessions` | `id, company_id, user_id, token_digest, expires_at, revoked_at?` | When using opaque server sessions, store a unique digest, expire and revoke by account and workspace. Add provider session material only if required, protected server-side. |

An external organizer owns a case through `proposals.owner_id`. They do not need a staff membership. Resolve internal privileges from an active membership on every request. Keep a revoked staff session from silently turning into an organizer session. If the chosen identity provider supplies equivalent session storage, document the mapping and omit duplicate state.

### 03 · Management and policy

| Table | Important columns | Integrity and lookup |
| --- | --- | --- |
| `company_invitations` | `id, company_id, email, name, invited_by, role, expires_at, redeemed_at?, revoked_at?, provider_ref?` | One outstanding invitation per company/email. Revoke expired entries before reissuing. Verify the invitee's identity on redemption. Store only a digest for any locally issued token. |
| `company_config_versions` | `id, company_id, version, criteria, products, duties, policy, created_by, created_at` | Immutable published rows. Unique company/version. Highest published version is current. Serialize publication on the company row. |

Create the initial admin before publishing version 1. Derive staff references from a membership in that company. Keep normalized criteria keys and maxima inside the version so old evaluations remain interpretable. Removing a product later must leave previous offer labels and terms readable.

### 04 · Private uploads

| Table | Important columns | Integrity and lookup |
| --- | --- | --- |
| `documents` | `id, company_id, uploader_id, storage_key, original_name, byte_size, media_type, state, extracted_content?, created_at` | Unique opaque storage key. Size 1 through 10,000,000 bytes. Index company/uploader/state. A pending deletion cannot be attached. |

Store application metadata in Supabase Postgres. Store bytes in [private Supabase Storage](04-private-documents.md#storage-decision) for the hosted prototype. Use the storage adapter for object operations. Keep the application `documents` table independent of Supabase-managed storage metadata. Store a stable opaque object key, never an expiring link.

Start with unlinked uploads. Add the proposal reference and version in 05 once `proposals` exists. Keep private extracted content separate from public file metadata. Leave extracted content null while real AI is disabled. For multiple extraction attempts, keep the run-specific output on the run and treat document extraction as a version-specific cache.

### 05 · Proposal history and reads

| Table or change | Important columns | Integrity and lookup |
| --- | --- | --- |
| `proposal_drafts` | `id, company_id, owner_id, submission_id, contact, document_id?` | Unique company/owner. Stable submission ID across edits. Enforce same-company document and check owner. |
| `proposals` | `id, company_id, owner_id, submission_id, request_fingerprint, ref, name, contact, event_date?, submitted_at` | Unique company/owner/submission and company/ref. Index company/submitted_at and company/owner/submitted_at. |
| Extend `documents` | `proposal_id?, version?` | Both null for unlinked uploads, both present for submitted PDFs. Unique company/proposal/version. Positive version. Add unique company/proposal/id for exact run references. |
| `proposal_events` | `id, company_id, proposal_id, seq, type, actor_id, actor_role, actor_name, at, command_id?, request_fingerprint?, document_id?, data` | Append only. Unique company/proposal/seq. Scope a client command key to company, authenticated actor and the proposal events operation including proposal ID. Index ordered history. |
| `notification_reads` | `company_id, user_id, event_id, read_at` | Composite primary key across company/user/event. Reference a same-company event. Only visible notification events may be marked read. |

Use a server-generated reference number, such as a database sequence with each company's prefix. Gaps are fine. Avoid allocating via an unlocked maximum. Require the submission key to match `submissionId`. The proposal row deduplicates submissions, and the event row deduplicates commands. Fingerprint the validated request so a key reused for different data returns `409`.

The history determines stage, assignment and which offer was accepted. Build the current DTO by combining ordered events with referenced records. Keep a single write path in Proposals. Locks, sequence allocation, business validation, dependent records and event insertion share one transaction and TypeORM transaction manager. Keep object storage, AI calls and email outside locks.

### 06 · Versioned offers

| Table or change | Important columns | Integrity and lookup |
| --- | --- | --- |
| `offers` | `id, company_id, proposal_id, author_id, kind, draft_kind?, version?, config_version_id?, currency, terms, total?, sent_at?` | `kind` is `draft` or `sent`. Unique draft per company/proposal/draft kind. Unique sent version per company/proposal. Add unique company/proposal/id. |
| Extend `proposal_events` | `offer_id?` | Composite foreign key to the same company's proposal and offer. A response must reference a sent row. |

Use partial unique indexes and checks. Drafts have `own` or `suggested` as their draft kind and may be incomplete. A sent row has a positive version, validated complete snapshot, computed total, policy version and sent time. Forbid changing or deleting sent rows. Insert a new sent row for every revision. Events reference that row. The API expands the snapshot when serializing history. Do not maintain an independently editable copy of sent terms in event JSON.

### 07 · Evaluation history and work queue

| Table or change | Important columns | Integrity and lookup |
| --- | --- | --- |
| `evaluation_runs` | `id, company_id, proposal_id, document_id, config_version_id, evidence_seq, requested_by, status, score?, result?, error_code?, attempts, available_at, lease_until?, claim_id?, started_at?, finished_at?` | Reference the exact same-case PDF row and same-company configuration. Nullable score in 0–100. Index company/proposal/created_at and company/status/available_at. |
| Extend `proposal_events` | `evaluation_run_id?` | Same-company, same-proposal run reference. Unique completion event per run. |

The referenced PDF row fixes its version. The worker can claim a run directly using the status and lease fields. Keep at most one active run per identical input tuple with a partial unique index. A later deliberate rerun can create a new row. Record the requesting reviewer on the completion event and distinguish worker execution in internal metadata. Preserve the run's input and output even if later evidence makes it stale.

## Access rules

| Caller | Allowed scope |
| --- | --- |
| Signed out | Session bootstrap, organizer registration and recovery only. Restrict portal lookup to configured origins. |
| Organizer | Own profile and own workspace-specific drafts, uploads, submitted cases and published offers. No internal events, evaluations, pending approvals or staff directory. |
| Reviewer | Active company cases and linked PDFs, internal views, evaluation actions and manual offers. No other organizer's unsubmitted files. |
| Company admin | Reviewer permissions plus that company's staff and configuration administration. No global user enumeration or global account deactivation. |
| Worker | Claimed company and run, referenced PDF and config, run result and controlled completion event. No membership or offer management. |

Enforce access in both scoped application queries and database policies. Separate migration ownership from restricted API and worker logins. Table owners normally bypass policies, as described in [PostgreSQL row security](https://www.postgresql.org/docs/17/ddl-rowsecurity.html). Runtime roles must not own tables, be superusers or hold `BYPASSRLS`.

Set verified company and actor context transaction-locally on the same pooled connection used for queries. Missing context must deny business reads and writes. Bootstrap access to portal lookup, session validation, global identity and membership resolution needs narrow, separately tested grants or routines. Never grant general access to the global user table to solve bootstrap. Authorize worker scheduling by configured company IDs and claim work within one tenant at a time. Test two tenants reusing a connection, including rollback.

## Change the schema safely

1. Inspect the configured destination without printing credentials. The app and CLI currently share a Supabase session-pooler URL. Starting the provided local Docker database with `npm run db:up` does not change the target. Select the isolated test URL explicitly for test migrations and fixtures. Check the app, CLI and test database separately. Follow [the repository rules](../../agent.md#backend-database-and-migrations) for shared or deployed targets. Keep generated SQL away from Supabase-managed schemas such as `auth` and `storage`.
2. Apply existing pending migrations before adding entities. Register new `*.entity.ts` files with the owning module. Use `npm run migration:generate -- src/database/migrations/CreateIdentity` for the first group and choose the corresponding name for later groups.
3. Review generated SQL, including downgrade behavior. Add custom SQL for row-level security on **every** new table, role grants, policies and any unsupported checks or indexes. Check TypeORM's migration table on a new Supabase project. Confirm `synchronize: false` and avoid schema changes on application startup.
4. If SQL could drop or lose data, stop before applying it, show the risk and obtain the required decision. Prefer additive columns, safe backfills and later constraints. Never edit an already shared migration.
5. Run `npm run migration:run` and `npm run migration:show`. Test with restricted runtime credentials on a clean test database and an upgrade from the previous group. Record migration filenames, outcomes and any local setup needed. Do not roll back shared data as a test.
