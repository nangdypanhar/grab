# Proposal lifecycle plan

One step per state of a proposal. Each step covers what the organizer, the reviewer and the admin see in that state, and the actions that leave it. It follows the "Proposal Lifecycle & Role-Based Workspace Specification" ("the spec" below).

## Tracker

The owner of a step updates its row. The statuses show the code on 2026-12-30.

| Step | State | Waiting on | Owner | Demo | API | Live | Needs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [00](00-groundwork.md) | Groundwork, shared by all states | – | | Review | Review | Review | – |
| [01](01-submitted.md) | `SUBMITTED` | System | | Review | Done | Review | 00 |
| [02](02-under-review.md) | `UNDER_REVIEW` | System, then reviewer | | Part | Part | To do | 01, decisions 1 and 2 |
| [03](03-clarification-required.md) | `CLARIFICATION_REQUIRED` | Organizer | | Part | To do | To do | 02 |
| [04](04-offer-draft.md) | `SELECTED_FOR_OFFER`, `DRAFT` | Reviewer | | Part | Part | Part | 02 |
| [05](05-pending-approval.md) | `PENDING_APPROVAL` | Admin | | Part | To do | To do | 04 |
| [06](06-approved.md) | `APPROVED` | Reviewer | | To do | To do | To do | 05 |
| [07](07-published.md) | `PUBLISHED` | Organizer | | Part | Part | Part | 06 |
| [08](08-counter-requested.md) | `COUNTER_REQUESTED` | Reviewer | | Part | Part | Part | 07 |
| [09](09-accepted.md) | `ACCEPTED`, end of the MVP | Nobody | | Part | Done | Part | 07 |
| [10](10-closed.md) | `REJECTED`, `DECLINED`, `WITHDRAWN`, `EXPIRED`, `APPROVAL_REJECTED` | Nobody | | Part | Part | Part | 07 |

- **Demo:** all three roles can click through the state in the browser demo.
- **API:** the backend enforces the state, with an end-to-end test.
- **Live:** the screens use the API (`VITE_DATA_MODE=live`).
- **Status words:** To do, Part, Review, Done.

The partnership after acceptance (agreement, fulfilment, report) is not in this plan. It gets its own record and its own plan.

## Order of work

1. One person does 00. It changes the files that every other step uses, so nobody else edits those files until it is merged.
2. Then two people can work side by side: 01 → 02 → 03 (review) and 04 → 05 → 06 → 07 → 08 → 09 (offer). Step 00 adds a sample case for every state, so the demo of an offer step does not wait for the review steps.
3. 10 comes last, because it touches every open state.

Inside a step, build the demo first and click through it with all three roles. Then do the API, then switch it on in live mode.

## States and history entries

A case is a list of history entries, and the newest entry that moves the case decides its state. This stays. The plan adds seven entries (marked "new") and no table for tasks: whose turn it is follows from the state.

| History entry | Written by | State it leads to | Tracker stage | Organizer sees |
| --- | --- | --- | --- | --- |
| `sent` | Organizer | `SUBMITTED`, `UNDER_REVIEW` | 2 Evaluation | Processing, then awaiting review |
| `asked` | Reviewer | `CLARIFICATION_REQUIRED` | 2 Evaluation | Action required |
| `replied` | Organizer | `UNDER_REVIEW` | 2 Evaluation | Awaiting review |
| `selected` (new) | Reviewer | `SELECTED_FOR_OFFER`, `DRAFT` | 3 Offer preparation | Offer preparation |
| `approval` | Reviewer | `PENDING_APPROVAL` | 3 Offer preparation | Offer preparation |
| `returned` (new) | Admin, or reviewer after approval | `DRAFT` | 3 Offer preparation | Offer preparation |
| `approved` (new) | Admin | `APPROVED` | 3 Offer preparation | Offer preparation |
| `refused` (new) | Admin | `APPROVAL_REJECTED` | Stops at 3 | Closed |
| `offer` | Reviewer | `PUBLISHED` | 4 Offer decision | Action required |
| `changes` | Organizer | `COUNTER_REQUESTED` | 4 Offer decision | Awaiting revised offer |
| `retained` (new) | Reviewer | `PUBLISHED` | 4 Offer decision | Action required |
| `accepted` | Organizer | `ACCEPTED` | 4 done | Offer accepted |
| `declined` | Organizer | `DECLINED` | Stops at 4 | Closed |
| `declined` | Reviewer | `REJECTED` | Stops at 2 | Closed |
| `withdrawn` (new) | Organizer (proposal) or reviewer (offer) | `WITHDRAWN` | Stops where it was | Closed |
| `expired` (new) | System | `EXPIRED` | Stops at 4 | Closed |

Organizers never receive `approval`, `returned` or `approved`. After a counter-request they therefore keep reading "Awaiting revised offer" while the new version goes through approval.

## Decisions

Work goes on with the default until someone decides otherwise. Write the answer into the last column.

| # | Question | Default in this plan | Blocks | Answer |
| --- | --- | --- | --- | --- |
| 1 | Which score does the reviewer see? `ai-engine` rates how complete a proposal is (7 criteria). The portal needs how well it fits Grab (4 criteria), and the cash limit depends on that. | None. Someone has to decide | 02 live | |
| 2 | May a reviewer decide when the AI is off or has failed? | Yes, with a written reason, marked "Decided without AI". **The spec says no.** Without this, live mode stops at step 02 until the AI is connected | 02 live and later | |
| 3 | May an admin also review and write offers? | No, as in the spec. Today the backend allows it | 00 | |
| 4 | May a reviewer change a published offer that the organizer has not answered? | No, as in the spec. Today both modes allow it. A mistake means withdrawing the offer, and that closes the case | 07 | |
| 5 | Can an admin end a case, or only return the offer? | Both | 05 | |
| 6 | When does a deadline end? | At the end of that day in Phnom Penh. The reviewer picks the date | 04, 10 | |
| 7 | What does the organizer read when a case closes? | The outcome and a message written for them. Never the score, internal reasons or who approved | 02, 05, 10 | |
| 8 | An offer is withdrawn before it was published. What does the organizer see? | The case closes with a message. The spec only covers published offers, and otherwise they would wait forever | 10 | |

## Rules for every step

- The backend checks permission, state and version under the case lock. Hiding a button is not a check.
- One action writes one entry. Add actions through `CommandsService.register`, which already handles retries and conflicts.
- Reasons for rejection, return, refusal and offer withdrawal are required and stored. The text for the organizer is a separate field.
- Home pages get no new cards. Lists and case pages carry the new information.
- Change the rules in both places: [`model.js`](../../frontend/src/features/proposals/model.js) for the demo and [`history.ts`](../../backend/src/proposals/history.ts) for the API.
- Entity changes follow [the migration workflow](../../agent.md#backend-database-and-migrations).

Before a status becomes Done, run in `frontend/`: `npm run lint`, `npm test`, `npm run test:e2e`, and for live `npm run test:e2e:live`. In `backend/`: `npm run lint`, `npm test`, `npm run test:e2e`.

This plan replaces three points of the [backend plan](../backend-plan/A1-master-plan.md): admins no longer inherit review rights, no offer goes out without approval, and cash above the limit goes to the admin instead of being blocked.
