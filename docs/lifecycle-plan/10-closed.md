# 10 · Closed

[Tracker](README.md) · Previous [07](07-published.md)

`REJECTED`, `DECLINED`, `WITHDRAWN`, `EXPIRED`, `APPROVAL_REJECTED` · Waiting on nobody

**Today:** only the two declines exist, one by the reviewer and one by the organizer. Nobody can withdraw, and nothing expires.

| Outcome | Comes from | Built in | Organizer reads |
| --- | --- | --- | --- |
| `REJECTED` | Reviewer, under review | 02 | Not selected, with the message |
| `APPROVAL_REJECTED` | Admin, pending approval | 05 | Not selected, with the message. Nothing about the approval |
| `DECLINED` | Organizer, published | 07 | You declined the offer |
| `WITHDRAWN`, proposal | Organizer, any state before acceptance | here | You withdrew the proposal |
| `WITHDRAWN`, offer | Reviewer, draft to counter-request | here | The offer was withdrawn, with the message (decision 8) |
| `EXPIRED` | Deadline, published or counter-request | here | The offer expired on this date |

## Build

**Demo**

- [ ] "Withdraw proposal" for the organizer and "Withdraw offer" for the reviewer. Both ask for confirmation, and the second one needs a reason.
- [ ] One closed view for all outcomes: the precise outcome for staff, the permitted one for the organizer. The tracker keeps the last stage that was reached and marks it as stopped.
- [ ] A published offer past its deadline shows as expired.

**API**

- [ ] Command `withdrawn` for the organizer and for the reviewer, with the states from the table.
- [ ] Work out expiry from the deadline whenever a case is read or changed, so it is correct even when no worker is running. The worker adds the `expired` entry for the history and the notification.
- [ ] A run that finishes after the case was closed stays in the history and changes nothing.

**Live**

- [ ] Both actions and the closed view.

## Done when

- [ ] Every outcome shows the right last stage, and no later stage looks done (scenario 9).
- [ ] No action works on a closed case, including an approval that arrives at the same moment as a withdrawal.
- [ ] One case per outcome: the lists, the tracker and the notifications agree for all three roles (scenario 10).
