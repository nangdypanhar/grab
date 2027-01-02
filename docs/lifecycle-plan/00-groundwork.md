# 00 · Groundwork

[Tracker](README.md) · Next [01](01-submitted.md)

Everything that all states share. One person does this first.

**Today:** seven stages, two roles on screen, no tracker with five stages. An admin signs in as a reviewer with extra permissions. The database accepts only the current entry types.

## Build

**Demo**

- [x] Add the new states to `STAGES`, `MOVES`, `ALLOWED`, `isYourTurn`, `nextStepPath`, `TURNS` and `NEWS` in [`model.js`](../../frontend/src/features/proposals/model.js). `STAGES` gets a third set of words for the admin, from the visibility matrix in section 4 of the spec.
- [x] Turn `approval` into a normal state. Remove the `pendingApproval` and `budgetNeedsApproval` flags and their uses.
- [x] Extend the other lists of stages: the enum in [`schema.js`](../../frontend/src/features/proposals/schema.js), `stageSeqOf` in [`offers/model.js`](../../frontend/src/features/offers/model.js) and the steps in [`nextStep.js`](../../frontend/src/features/proposals/nextStep.js). Live mode rejects a case whose stage is missing from the enum.
- [x] Show the five tracker stages and "Waiting on …" on the case page of every role. Reuse `Stages` from [`Progress.jsx`](../../frontend/src/shared/ui/Progress.jsx), which `OrganizerCase` already uses.
- [x] Add five filters to the proposal lists: Requires my action, Waiting for others, Processing, Needs attention, Closed.
- [x] Add an admin to the demo accounts and the start page. The admin uses the `/reviewer` pages, and the permission `offers:approve` decides what they can do.
- [x] Add one sample case per state, and raise the version of the demo store so that old browser data is replaced.

**API**

- [x] One migration for all steps, so that parallel work does not collide:
  - the seven new entry types
  - `actor_role` also accepts `admin` and `system`, and `actor_id` may be empty for `system`
  - insert policies: the organizer adds `replied` and `withdrawn`; the reviewer `asked`, `selected`, `approval`, `returned`, `retained` and `withdrawn`; the admin only `approved`, `returned` and `refused`; the worker `expired`
  - the read policy hides `approval`, `approved` and `returned` from organizers
- [x] Extend `MOVES` and `PRIVATE_TYPES` in [`history.ts`](../../backend/src/proposals/history.ts) in the same way.
- [x] Let a command name `admin` as its actor in [`commands.service.ts`](../../backend/src/proposals/commands.service.ts). It only knows organizer and reviewer.
- [x] Give admins `offers:approve` and remove `proposals:review` and `offers:write` in [`sessions.service.ts`](../../backend/src/identity/sessions.service.ts) (decision 3). Correct the tests and seed data that review as an admin.
- [x] Extend the lists in [`notifications.service.ts`](../../backend/src/notifications/notifications.service.ts): the admin hears of `approval`, the reviewer of `approved`, `returned` and `refused`.

**Live**

- [x] The session of an admin shows the admin wording and the tracker.

## Done when

- [x] A unit test compares the status words and the responsible role with the visibility matrix, for every state and all three roles.
- [x] Older cases without the new entries still show the correct state.
- [x] The JSON for an organizer has no private entry, and its state and "last updated" do not change when only a private entry is added.
- [x] An admin gets `403` for reviewer actions, and a reviewer gets `403` for admin actions.
