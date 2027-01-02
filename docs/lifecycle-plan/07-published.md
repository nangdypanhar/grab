# 07 · Published

[Tracker](README.md) · Previous [06](06-approved.md) · Next [08](08-counter-requested.md), [09](09-accepted.md) or [10](10-closed.md)

`PUBLISHED` · Stage 4 Offer decision · Waiting on the organizer

**Today:** accept, decline and request changes work in both modes, and an answer to an older version is refused. There is no deadline, and the reviewer can replace the offer at any time.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Action required: respond to offer", terms and deadline | Accept, request changes, decline |
| Reviewer | "Awaiting organizer decision" | Read, withdraw the offer (step 10) |
| Admin | "Awaiting organizer decision" | Read |

## Build

**Demo**

- [ ] Show the deadline on the offer, in the next-step card and in the lists.
- [ ] Remove "Change offer" for the reviewer (decision 4).

**API**

- [ ] Refuse every answer after the deadline, checked under the case lock.

**Live**

- [ ] The deadline and the changed buttons.

## Done when

- [ ] The organizer reads exactly the published version and can answer once.
- [ ] On the last day an answer counts. On the next day it is refused.
- [ ] Neither the reviewer nor the admin can accept for the organizer.
