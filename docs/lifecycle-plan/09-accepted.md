# 09 · Accepted

[Tracker](README.md) · Previous [07](07-published.md)

`ACCEPTED` · Stage 4 done · Waiting on nobody. The MVP ends here.

**Today:** accepting works in both modes. The screens promise more than that: "Your partnership is confirmed", an agreement within 3 working days, and in the demo a list of partnership tasks.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Offer accepted", the accepted version | Read, print |
| Reviewer | "Offer accepted" | Read |
| Admin | "Commitment accepted" | Read |

## Build

**Demo**

- [ ] Remove the task list and the promise of an agreement from [`nextStep.js`](../../frontend/src/features/proposals/nextStep.js) and the offer pages.
- [ ] The tracker shows four stages as done and Partnership as "Later".

**API**

- [ ] Nothing new.

**Live**

- [ ] The same wording.

## Done when

- [ ] All three roles see the same accepted version, and nobody has an open task (scenario 7).
- [ ] No page says that a partnership is active.
