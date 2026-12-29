# API endpoints

Every endpoint that is built, to check one by one. Mark a row with ✅ in the last column when you have tried it.

| What | Address |
|---|---|
| Backend | `http://localhost:3001` (needs `PORT=3001` in `backend/.env`) |
| Frontend | `http://localhost:5173` |
| Swagger, to try the endpoints | `http://localhost:3001/docs` |
| OpenAPI file, outside production | `http://localhost:3001/api/v1/openapi.json` |

Every endpoint starts with `/api/v1`.

**Who can call it**

- **Anyone**: no sign-in needed
- **Signed in**: any account
- **Organizer**: organizers only
- **Staff**: reviewers and administrators
- **Admin**: administrators only

## Sign-in and account

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `GET` | `/api/v1/session` | Who is signed in, or `null` | Anyone | ☐ |
| `POST` | `/api/v1/session` | Sign in | Anyone | ☐ |
| `DELETE` | `/api/v1/session` | Sign out | Anyone | ☐ |
| `POST` | `/api/v1/accounts` | Register as an organizer | Anyone | ☐ |
| `PATCH` | `/api/v1/account` | Edit your profile | Signed in | ☐ |
| `POST` | `/api/v1/password-links` | Ask for a password reset link | Anyone | ☐ |
| `POST` | `/api/v1/password-resets` | Set a new password | Holder of a reset link | ☐ |

## People and invitations

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `GET` | `/api/v1/people` | List staff and open invitations | Admin | ☐ |
| `POST` | `/api/v1/people/invitations` | Invite a reviewer | Admin | ☐ |
| `PUT` | `/api/v1/people/:accountId/access` | Give or remove access | Admin | ☐ |
| `POST` | `/api/v1/invitations/accept` | Accept an invitation | Holder of an invitation link | ☐ |

## Company and settings

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `GET` | `/api/v1/company` | Read the company | Signed in | ☐ |
| `PATCH` | `/api/v1/company` | Rename the company | Admin | ☐ |
| `GET` | `/api/v1/company/config` | Current products, duties and offer rules | Staff | ☐ |
| `GET` | `/api/v1/company/config-versions` | History of the settings | Admin | ☐ |
| `POST` | `/api/v1/company/config-versions` | Publish new settings | Admin | ☐ |

## Documents

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `POST` | `/api/v1/documents` | Upload a PDF, 10 MB at most | Organizer | ☐ |
| `GET` | `/api/v1/documents/:id/content` | Download a PDF | Its uploader, and staff once it is submitted | ☐ |
| `DELETE` | `/api/v1/documents/:id` | Delete an unused PDF | Organizer who uploaded it | ☐ |

## Proposals

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `GET` | `/api/v1/proposal-draft` | Read your draft, or `null` | Organizer | ☐ |
| `PATCH` | `/api/v1/proposal-draft` | Save your draft | Organizer | ☐ |
| `POST` | `/api/v1/proposals` | Submit a proposal | Organizer | ☐ |
| `GET` | `/api/v1/proposals` | List proposals. Organizers see only their own | Signed in | ☐ |
| `GET` | `/api/v1/proposals/:id` | Read one proposal | Signed in | ☐ |
| `POST` | `/api/v1/proposals/:id/events` | Take an action, see below | Signed in | ☐ |

Submitting and taking an action both need an `Idempotency-Key` header. For a submission it equals `submissionId`.

### Actions of `POST /api/v1/proposals/:id/events`

The body is `{ "type": "...", "data": { ... } }`.

| `type` | What it does | Who | Checked |
|---|---|---|---|
| `assign` | Take the proposal | Staff | ☐ |
| `offer` | Send an offer | Staff | ☐ |
| `declined` | Decline the proposal | Staff | ☐ |
| `accepted` | Accept the current offer | Organizer | ☐ |
| `changes` | Ask for changes to the offer | Organizer | ☐ |
| `declined` | Decline the offer | Organizer | ☐ |

## Offer drafts

Add `?kind=own` to `GET` or `PUT` for the offer that a reviewer writes from scratch.

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `GET` | `/api/v1/proposals/:id/offer-draft` | Read the draft, or `null` | Staff | ☐ |
| `PUT` | `/api/v1/proposals/:id/offer-draft` | Save the draft | Staff | ☐ |
| `DELETE` | `/api/v1/proposals/:id/offer-draft` | Clear both drafts | Staff | ☐ |

## Notifications

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `GET` | `/api/v1/notifications/read` | What you have read | Signed in | ☐ |
| `POST` | `/api/v1/notifications/read` | Mark as read | Signed in | ☐ |

## AI evaluation

These need no sign-in yet. Add one before the API is public. The frontend does not use them yet, and they need `ai-engine` running.

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `POST` | `/api/v1/proposal-evaluations` | Upload a PDF, DOCX or PPTX (50 MB at most) to score | Anyone | ☐ |
| `GET` | `/api/v1/proposal-evaluations/:id` | Read the result. Repeat until `completed` or `failed` | Anyone | ☐ |

## System

| Method | Endpoint | What it does | Who | Checked |
|---|---|---|---|---|
| `GET` | `/api/v1/health` | Health check | Anyone | ☐ |
| `GET` | `/api/v1` | Sample "Hello World!" | Anyone | ☐ |

## Not built yet

The frontend has code for these, but the backend does not answer them.

| Endpoint | For |
|---|---|
| `POST /api/v1/proposals/:id/analyses` | AI score of a proposal |
| `GET /api/v1/analyses/:id` | Result of that score |
| `GET`, `PATCH`, `DELETE /api/v1/proposals/:id/answer-draft` | Draft answers to questions |
| `asked`, `replied`, `message`, `note`, `task`, `approval`, `analysis` through `/events` | Discussion, tasks, cash approval and analysis |

## Notes for testing

- Sign in first with `POST /api/v1/session`. The browser keeps the cookie for the other calls.
- A write (`POST`, `PUT`, `PATCH`, `DELETE`) has to come from a portal address, so outside a browser send an `Origin` header that matches the host. Only the AI evaluation endpoints do not need it.
- Errors look like `{ "message": "..." }`.
