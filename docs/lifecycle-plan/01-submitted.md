# 01 · Submitted

[Tracker](README.md) · Previous [00](00-groundwork.md) · Next [02](02-under-review.md)

`SUBMITTED` · Stage 1 ends, stage 2 begins · Waiting on the system

**Today:** works in the demo and live. One PDF, contact details, a draft that is saved, and a second click that does not create a second case. The sponsor follows from the address of the portal.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Processing proposal", tracker with Submission done | Open the PDF, withdraw (step 10) |
| Reviewer | The case under Processing | Open it, assign it to themselves |
| Admin | The case under Processing | Open it |

Until step 02 starts an evaluation, a new proposal goes straight to `UNDER_REVIEW`: the organizer reads "Awaiting sponsor review", and the reviewer can act at once.

## Build

**Demo**

- [x] Show the tracker on the page after sending, and say what happens next.

**API**

- [x] Nothing new. Step 02 starts the evaluation.

**Live**

- [x] The same page with live data.

## Done when

- [x] After sending, all three roles see Submission as done and Evaluation as the current stage.
- [x] A PDF that is too large, a file of another type and missing contact details still show their errors.
