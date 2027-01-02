# 08 · Counter requested

[Tracker](README.md) · Previous [07](07-published.md) · Next [05](05-pending-approval.md) or back to [07](07-published.md)

`COUNTER_REQUESTED` · Stage 4 Offer decision · Waiting on the reviewer

The spec calls this optional. It is in the plan because requesting changes already works in both modes.

**Today:** the organizer describes the changes, and the reviewer sends a new offer without approval. The reviewer cannot keep the old terms.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Awaiting revised offer", the old terms as read-only | Wait, withdraw (step 10) |
| Reviewer | "Action required: review requested changes" | Revise, keep the terms, withdraw the offer (step 10) |
| Admin | "Negotiation in progress" | Read |

## Build

**Demo**

- [ ] Two choices next to the organizer's request: "Revise offer" opens the editor with the last terms, "Keep the terms" asks for confirmation.
- [ ] Replace "Decline" with withdrawing the offer (step 10).

**API**

- [ ] Command `retained`, only while the deadline has not passed. The published version can be answered again.
- [ ] The command `approval` also works from this state. The new version goes through steps 05 and 06.
- [ ] Remove `changes` from the states in which a reviewer can reject the proposal.

**Live**

- [ ] The same choices with live data.

## Done when

- [ ] A counter-request leads through a new approval to version 2. Version 1 stays readable and cannot be accepted (scenario 8).
- [ ] While the request is open, the old offer cannot be accepted. After "Keep the terms" it can.
