# 05 · Pending approval

[Tracker](README.md) · Previous [04](04-offer-draft.md) · Next [06](06-approved.md), back to [04](04-offer-draft.md) or closed in [10](10-closed.md)

`PENDING_APPROVAL` · Stage 3 Offer preparation · Waiting on the admin

**Today:** the demo has a "Simulate the approval" link that also sends the offer. Live has no approval, and blocks cash above the limit.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Offer preparation" | Wait, withdraw (step 10) |
| Reviewer | "Awaiting Admin approval", the submitted terms | Read |
| Admin | "Action required: approve offer" | Approve, return, reject the commitment |

## Build

**Demo**

- [ ] Approval list for the admin: the proposal list filtered to this state, with organizer, reviewer, requested and offered amount, and waiting time. It is the first page an admin sees.
- [ ] Approval page: the terms, the hints from step 04, the reviewer's reason for selecting, the score with its evidence, and the PDF.
- [ ] Three actions: approve, return with a reason, reject the commitment with an internal reason and a message to the organizer.
- [ ] Remove "Simulate the approval".

**API**

- [ ] New kind `candidate` in [`offer.entity.ts`](../../backend/src/offers/offer.entity.ts) for submitted terms. Two database rules have to change with it: history entries may only point at sent offers, and only sent offers are protected from changes. A candidate needs the same protection.
- [ ] Commands `approved`, `returned` and `refused` for the admin. Each names the candidate it is about, and is refused when that is no longer the current one.
- [ ] Nobody approves a version they submitted themselves.
- [ ] Store the policy version and the hints with the decision.

**Live**

- [ ] The approval list and page. Do not show a budget balance: there is no budget data.

## Done when

- [ ] The reviewer cannot publish before approval, and the organizer sees no change (scenario 4).
- [ ] Return leads to a revised candidate, and the admin approves exactly that one. The returned candidate and its reason stay readable (scenario 5).
- [ ] Two admins who decide at the same time produce one decision.
