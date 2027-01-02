# 04 · Selected for offer, draft

[Tracker](README.md) · Previous [02](02-under-review.md) · Next [05](05-pending-approval.md)

`SELECTED_FOR_OFFER`, `DRAFT` · Stage 3 Offer preparation · Waiting on the reviewer

**Today:** the offer editor works in both modes and saves drafts. It opens without a selection, has no response deadline, and its button sends the offer straight to the organizer.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Offer preparation", nothing about the terms | Wait, withdraw (step 10) |
| Reviewer | "Action required: draft offer", or "revise offer" with the admin's reason | Edit, save, submit for approval |
| Admin | "Offer being prepared", or "Returned for revision" | Read |

## Build

**Demo**

- [ ] Open the editor only after selection, after a return and after a counter-request.
- [ ] Add a required response deadline. The conditions stay where they are: the terms of each part and the note.
- [ ] The button becomes "Submit for approval". `prepareOffer` in [`offers/model.js`](../../frontend/src/features/offers/model.js) always leads to approval. Its reasons become hints for the admin.
- [ ] Show the reason of a return above the editor.

**API**

- [ ] Accept drafts only in these states. Today every open case accepts them.
- [ ] Add the deadline to the draft and offer terms.
- [ ] Command `approval`: check the terms, freeze them as a candidate and move the case. In [`policy.ts`](../../backend/src/offers/policy.ts), separate errors that block (unknown product, wrong total) from hints for the admin (cash above the limit, no score).

**Live**

- [ ] The editor with the deadline and the new button.

## Done when

- [ ] A draft without a contribution, a duty or a future deadline cannot be submitted, and the message says what is missing.
- [ ] After submitting, later edits do not change what the admin sees.
- [ ] The organizer sees no terms, in the page and in the JSON (scenario 4).
