# 06 · Approved

[Tracker](README.md) · Previous [05](05-pending-approval.md) · Next [07](07-published.md)

`APPROVED` · Stage 3 Offer preparation · Waiting on the reviewer

**Today:** the state does not exist. A reviewer sends an offer directly from review, after a counter-request, or on top of a published offer.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Offer preparation" | Wait, withdraw (step 10) |
| Reviewer | "Action required: publish offer", the approved terms | Publish, or take back to change the terms |
| Admin | "Approved, awaiting publication" | Read |

## Build

**Demo**

- [ ] The approved offer, read-only, with "Publish offer" and "Change terms". The second one warns that the approval is lost.

**API**

- [ ] The command `offer` takes the ID of the approved candidate instead of terms, and works from this state only. The candidate becomes the sent offer and its terms are not touched. It gets its version number now, so organizers see no gaps.
- [ ] Refuse publishing when the deadline has passed. The reviewer then takes the offer back.
- [ ] Command `returned` for the reviewer, from this state only. It cancels the approval.
- [ ] Rewrite the tests that send an offer directly ([`journey.e2e-spec.ts`](../../backend/test/journey.e2e-spec.ts), [`exit-checks.e2e-spec.ts`](../../backend/test/exit-checks.e2e-spec.ts), the live browser test).

**Live**

- [ ] The same page with live data, and no other way to send an offer.

## Done when

- [ ] The published terms equal the approved ones, checked in a test.
- [ ] After "Change terms", the old approval cannot be used to publish.
- [ ] The organizer gets a notification and the task to respond (scenario 6).
