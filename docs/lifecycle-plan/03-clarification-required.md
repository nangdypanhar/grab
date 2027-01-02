# 03 · Clarification required

[Tracker](README.md) · Previous [02](02-under-review.md) · Returns to [02](02-under-review.md)

`CLARIFICATION_REQUIRED` · Stage 2 Evaluation · Waiting on the organizer

**Today:** the demo has questions, answers and a revised PDF. Live has none of it: the commands do not exist and [`view.ts`](../../backend/src/proposals/view.ts) always returns empty questions and answers.

| Role | Sees | Can do |
| --- | --- | --- |
| Organizer | "Action required: provide clarification", the questions | Answer, attach a revised PDF |
| Reviewer | "Awaiting organizer response", their questions | Read |
| Admin | "Awaiting organizer" | Read |

## Build

**Demo**

- [ ] Allow questions only while the case is under review. Today they are also possible after a counter-request and while earlier questions are open.
- [ ] After the answer, the case is processing again and then returns to the reviewer.

**API**

- [ ] Command `asked` with at least one question, from under review.
- [ ] Command `replied` with one answer per question, from clarification required. A revised PDF becomes the next version in the same transaction.
- [ ] Fill the questions, answers and versions in `view.ts`.
- [ ] A reply starts a new run on the new inputs.

**Live**

- [ ] Switch on the questions and answers of the discussion page. Free messages and private notes stay in the demo only.

## Done when

- [ ] Both sides see Evaluation as the current stage. Only the organizer has an action (scenario 2).
- [ ] After a reply with a new PDF, both versions open, the old result is marked outdated and a new run starts (scenario 3).
- [ ] A second reply to the same questions is refused.
