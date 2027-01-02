# 02 · Under review

[Tracker](README.md) · Previous [01](01-submitted.md) · Next [03](03-clarification-required.md) or [04](04-offer-draft.md)

`UNDER_REVIEW` · Stage 2 Evaluation · Waiting on the system, then on the reviewer

**Today**

- The demo plays recorded results. It has no "Select for offer" and no failed evaluation.
- The backend has a queue and a worker for evaluations ([`evaluation/`](../../backend/src/evaluation)), but no AI is connected, no route exists and nothing starts a run.
- `ai-engine` is only reachable through `/api/v1/proposal-evaluations`. Its results belong to no proposal, and **the route is open to anyone without signing in**.

| Condition | Organizer | Reviewer | Admin |
| --- | --- | --- | --- |
| Run queued or running | Processing proposal | AI evaluation running, no decision yet | Processing |
| Run failed | Processing issue | Evaluation failed: run again, or ask for a new PDF | Processing exception |
| Run completed | Awaiting sponsor review | Review required: select, reject, ask, run again | Under review |

## Build

**Demo**

- [ ] "Select for offer" with a required reason, in [`DecisionBar.jsx`](../../frontend/src/features/proposals/components/DecisionBar.jsx). It replaces going straight to the offer.
- [ ] Reject with an internal reason and a message to the organizer. The decline page already does this.
- [ ] States for running and failed, with "Run again".

**API**

- [ ] Commands `selected` and reviewer `declined`, both only from under review. They need a current, completed run, or a written reason for deciding without AI (decision 2).
- [ ] Connect `ai-engine` to the five interfaces in [`contracts.ts`](../../backend/src/evaluation/contracts.ts). Needs decision 1: the engine does not return points for the company's criteria.
- [ ] Start a run when a proposal is submitted, if the AI is switched on. Today only staff may insert runs, and the worker signs the result with the name of the person who asked. An automatic run is signed by the system.
- [ ] Routes to start, follow and read a run, as in the [API contract](../backend-plan/api-contract.md#07--background-analysis).
- [ ] Remove the open `/api/v1/proposal-evaluations` route or put it behind a staff sign-in.

**Live**

- [ ] Switch on the analysis page and the score. The browser no longer writes the `analysis` entry itself.

## Done when

- [ ] A submitted PDF shows as processing. When the run ends, the reviewer has the task "Review evaluation" (scenario 1).
- [ ] While a run is active, and when the result is outdated, selecting and rejecting are refused by the server.
- [ ] A failed run can be repeated. Earlier runs stay readable with the criteria version they used.
- [ ] The organizer never receives the score or the internal reason.
