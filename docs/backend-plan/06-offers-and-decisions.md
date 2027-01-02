# 06 · Manual offers and exact-version decisions

[Master plan](A1-master-plan.md) · [Schema](schema.md#06--versioned-offers) · [API contract](api-contract.md) · Next [07](07-evaluation-worker.md)

**Requires** 05. **Deliver** the first complete live milestone. Keep AI disabled for the acceptance test.

## Inspect first

Read [offer API](../../frontend/src/features/offers/api.js), [terms and policy](../../frontend/src/features/offers/model.js), [builder](../../frontend/src/features/offers/components/OfferBuilder.jsx), [organizer responses](../../frontend/src/features/offers/components/OrganizerOffer.jsx), [command validation](../../frontend/src/features/proposals/schema.js) and [existing lifecycle examples](../../frontend/tests/e2e/lifecycle.spec.js).

## Implementation order

1. Create `offers/` and apply the [06 migration group](schema.md#06--versioned-offers). Keep draft reads and edits inside Offers. Register decision handlers with the Proposals command service. Every sent version and its event must commit or roll back together.
2. Implement draft reads, saves and deletion. Match the two editor modes and allow partially completed terms in drafts. Keep them internal. Reject edits to closed proposals. On successful publish clear the drafts inside the transaction. In live mode coordinate pending autosaves and remove the builder's redundant post-send deletion so it cannot erase a newer draft. Preserve mock cleanup.
3. Build a policy service using the active company configuration. Validate allowed products, positive integer values, duties and text lengths. Compute the total from the outgoing parts. Check the exact outgoing terms against the current policy and available evidence. Reject forged totals, approvals and unknown products. Store the policy version and enough label and duty information to reproduce the letter later.
4. For live mode, allow eligible in-kind offers with no score. Block over-limit, unconfirmed cash and other approval-required sends with an actionable explanation. Keep the simulated approval path in mock mode. Do not create a pending approval that nobody can resolve. If a real approval flow is subsequently agreed, specify its actor and exact frozen terms in a separate change.
5. Implement the [transition matrix](api-contract.md#0506--allowed-transitions). Capture `expectedStageSeq` when the reviewer checks a live offer. Pass it through the frontend command validator. Under the case lock, check idempotency, compare the latest stage change and insert the next immutable version. Bind acceptance, changes and organizer decline to the active sent `offerId`. Staff decline is a distinct proposal decision before an actionable offer.
6. Return sent snapshots in `offers`, `offer` and the corresponding event. Preserve older letter views. Ensure the current case state makes prior versions read-only. The organizer sees the reviewer message, never internal scoring or private reasons. Keep retries from leaking hidden details or generating additional events.
7. Enable live writing, revision, print and response actions. Map the current company's allowed product catalog and duties to the editor. Preserve Grab's demo presentation. A failed analysis fetch must leave the manual path usable. Remove live prompts to open discussion, simulate leadership or execute tasks, including the accepted summary in [nextStep.js](../../frontend/src/features/proposals/nextStep.js).

## Exit checks

- [ ] In separate live browser contexts, submit one PDF, retrieve the same PDF as reviewer, send a manual ride offer and accept it as organizer. Reload both accounts. Record matching case ID, offer ID, version and accepted state using test data.
- [ ] In another case, request changes on v1 and send v2. Both snapshots are readable and v1 stays unchanged. A stale v1 response gets `409`. Accepting v2 produces exactly one decision.
- [ ] Exercise both decline paths. Test conflicting reviewer sends, an accept-versus-replace race and double clicks with the same key. The database records one permitted outcome for each conflict.
- [ ] Block forged terms, unknown products, unapproved cash, cross-case offer IDs, another organizer's response, staff from another company and organizer draft access. A failed send preserves the draft.
- [ ] Run the live tests with no AI credentials. Record milestone evidence, migration status and unresolved approval choices in the master plan.
