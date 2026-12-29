# 05 · Submit and review a real proposal

[Master plan](A1-master-plan.md) · [Schema](schema.md#05--proposal-history-and-reads) · [API contract](api-contract.md) · Next [06](06-offers-and-decisions.md)

**Requires** 03 and 04. **Deliver** a full live handoff from an organizer's PDF to the correct company's reviewer queue. Both users can reload it. The bell works without chat.

## Inspect first

Read [proposal API](../../frontend/src/features/proposals/api.js), [schemas](../../frontend/src/features/proposals/schema.js), [mock behavior](../../frontend/src/features/proposals/mock.js), [proposal hooks](../../frontend/src/features/proposals/hooks/useProposals.js), [read model](../../frontend/src/features/proposals/model.js), [notification hook](../../frontend/src/features/notifications/hooks/useReadState.js) and [submission scenarios](../../frontend/tests/e2e/submission.spec.js).

## Implementation order

1. Create `proposals/` and `notifications/`. Apply the [05 migration group](schema.md#05--proposal-history-and-reads), extending the document table additively. Keep proposal metadata, case events and file bytes in their designated stores. Preserve the identity between the organizer and reviewer view of one case.
2. Implement the organizer's `GET/PATCH /proposal-draft`. Allocate `submissionId` on first save and keep it stable. Merge partial changes while distinguishing an omitted document from an explicit null. Only associate the owner's eligible upload. Preserve the old file until the draft points at its replacement. Extend deletion guards for draft and historical references. Handle autosaves still in flight at submit time.
3. Implement `POST /proposals`. Validate the submitted contact snapshot, resolve the real uploader and compare the supplied metadata to the file record. Require the matching idempotency key. Check for an existing submission **before** rejecting a consumed draft or attached PDF. Use uniqueness and conflict recovery for concurrent identical submissions.
4. In one short transaction, lock the relevant draft and document, allocate the human reference, create proposal metadata, link version 1, append one `sent` event with server time and actor, then clear the matching draft. Rollback preserves the draft and PDF. A retry cannot consume a newly created draft. Never use the contact email to infer ownership.
5. Implement the one case-command service. Scope and lock the proposal, resolve a duplicate key, check actor, current stage and body, execute domain validation and append exactly one ordered event in the same transaction. Start with `assign` to self. Reserve versioned offer decisions for 06 and internal evaluation completion for 07. Reject unrecognized, deferred and server-only commands.
6. Implement list and detail with explicit server serializers. Use the [read contract](api-contract.md#0405--files-submission-and-reads) and the submitted mock case for empty values. Load related events and document metadata in batches. Keep a stable event order. Return full cases in the array. A reviewer sees linked files in their own company, including historical versions. Organizers see only their own submissions and public fields.
7. Implement `GET/POST /notifications/read` with company/account scoping. Return a stable `before` date, for example the earliest valid date when no cutoff is needed. Persist only visible IDs and deduplicate repeats. The React bell derives items from visible events. Avoid adding messaging or a second notification feed.
8. Wire a local live browser test using the [08 setup](08-verification-and-handoff.md#live-browser-suite). Keep mock mode intact. In live mode hide deferred discussion, clarification and task controls and guard direct routes. Ensure a new case opens a usable PDF summary while analysis is unavailable. Gate offer actions until 06. Keep live AI actions disabled through 07A and 08 unless separately integrated under 07B. Check [routes](../../frontend/src/app/routes.jsx), [decision bar](../../frontend/src/features/proposals/components/DecisionBar.jsx) and [role layout](../../frontend/src/app/layouts/RoleLayout.jsx).

## Exit checks

- [ ] Organizer A saves, replaces, reloads and submits a PDF. A reviewer in Grab finds the same ID and reference, assigns it and opens byte-identical content. Verify list, detail, search and unread state across reload.
- [ ] Organizer B and a Riverlight reviewer get `404` for known case and file IDs. Their lists and bell entries reveal nothing. A forged owner, document reference or contact email cannot transfer ownership.
- [ ] Concurrent double submit yields one case, one version and one `sent` event. Reused key with changed input returns `409`. A forced write failure preserves the draft. A delete-versus-submit race never leaves a submitted file missing.
- [ ] Organizer JSON excludes assignment and staff-only fields at every nesting level. The reviewer sees pending analysis and no invented event date or score. Read-state changes do not affect another account.
- [ ] Record migration names, live proof and the command-service entry point for 06 and 07 in the master plan.
