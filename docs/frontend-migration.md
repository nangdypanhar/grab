# Frontend migration

The approved prototype in `design-prototype-v2/` now runs as a React app in `frontend/`. This page records what changed, what differs from the prototype, how it was checked and what is still open. The brief was [`frontend-migration-handoff.md`](frontend-migration-handoff.md).

## What changed

- React 19 and Vite 8, one app and one static deployment for both roles. The unfinished Next.js edits in `package.json` and the lockfile were replaced by a Vite baseline.
- Every page has an address, and proposals keep theirs by ID.
- The code is split into `app`, `features` and `shared`. `npm run lint` checks who may import whom. See [`agent.md`](../agent.md).
- Each proposal has one history. Its state, thread, queue row, notifications and tasks follow from that history.
- The demo keeps its records in localStorage and real PDF files in IndexedDB. Both survive a reload.
- The old screens, Tailwind, shadcn/ui and TipTap are gone. They are in the git history. `frontend/public/samples/Updated_Proposal_National_Youth_Festival.pdf` belonged to them, is no longer used and was left in place.
- The backend was not changed.

## Differences from the prototype

At 390, 1024 and 1440 px, most of the 23 compared pages match the prototype in all but a fraction of a percent of their pixels. The start, sign-in and "proposal sent" pages differ because their texts changed. Some phone pages are 1 px shorter.

| Change | Why |
| --- | --- |
| The Design system page and its link are not in the app | It documents the prototype. Open it there |
| New proposals use a real PDF. Attachments are PDF only | The rule for the first file holds for all files |
| "Replace" next to an attached PDF, and a version picker in the PDF viewer | Needed for real files with versions |
| Sent questions are shown as a list, not as locked fields | Easier to read |
| "Outdated" next to a score, and "Not analyzed" next to "No score" | These are three different states |
| "Remove the last one" in the list of questions | An added question could not be removed |
| An offer that was sent can be opened while a new one is written | An answer belongs to the terms that were sent |
| An offer that was started empty has its own draft | It overwrote the draft of the suggested offer |
| A new account starts empty | In the prototype it took over the sample organizer |
| No promise of an email after sending | The demo sends none |

## Checks

Run on 27 December 2026 on Windows with Node 24.22 and the Chromium of Playwright 1.66, from `frontend/`:

| Command | Result |
| --- | --- |
| `npm ci`, `npm run build`, `npm run dev` | Work without errors. The build warns that the main file is over 500 kB (180 kB compressed) |
| `npm run lint` | No findings, import boundaries fine |
| `npm test` | 20 of 20 |
| `npm run test:e2e` | 23 of 23, against the production build with `npm run preview` |

The browser tests cover the acceptance list of the brief: a real PDF with equal bytes for both roles after a reload, wrong type and size, direct links, filters, the Riverside Music Weekend case with a second offer, both declines, the approval above the limit, private notes and offers, keyboard, 320 px, the phone menu, reduced motion and the printed letter. A score of 0 against no score is covered by the unit tests only, because no sample proposal has a score of 0. The inline view of a PDF was checked by eye in Chromium.

## Not checked

- Firefox, Safari and real phones
- Screen readers. Names, roles, focus and announcements were built and partly tested, but nobody listened to them
- Live mode. The backend has no endpoints for it, so only the code path exists

## Open integration points

`VITE_DATA_MODE=live` sends every action to `VITE_API_URL`. The backend needs:

- The endpoints in `src/features/*/api.js`, with the answers that the zod schemas describe
- A session in a secure cookie, and access checks for every proposal, file and action. The checks in the browser protect nothing
- `Idempotency-Key` on `POST /proposals` and `POST /proposals/:id/events`, so that a retry counts once
- The approval limits checked again on the server
- Storage and scanning of PDF files, a real analysis, approval by leadership and email

The host must serve `index.html` for every address that is not a file.
