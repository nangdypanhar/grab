# AI engine API

How to connect the frontend, the backend and the database to the AI engine in `ai-engine/`. It reads proposals, extracts their details, and scores them.

The exact schema of every request and response is at <http://127.0.0.1:8000/docs> while the engine runs. `/openapi.json` has the same information for code generators such as `openapi-typescript`.

## In short

1. An organizer sends a proposal. The backend passes the file to the engine.
2. The engine reads it, extracts the facts (`information`) and scores it (`evaluation`). This takes minutes.
3. The backend saves both. The reviewer's page shows them.
4. Not connected yet: the engine can suggest what the reviewer could do (`advice`). The reviewer's decision is sent back, and later advice learns from it.

The AI helps a reviewer and never decides. Its scores have not been compared with scores by Grab's reviewers yet, so show them as a guide.

**Who builds what.** A frontend developer can build the screens from this guide. Framework and advice screens also need new backend routes and tables, described under [Backend and database](#backend-and-database). Until they exist, use the engine directly, as explained below.

## How the parts connect

```
Browser  →  NestJS backend (/api/v1, port 3001)  →  AI engine (port 8000)  →  Groq
                      ↓
                 PostgreSQL
```

- **The browser calls the backend, not the engine.** The engine has no login: anyone who can reach it can evaluate documents and approve frameworks.
- **The backend saves evaluations.** The engine forgets them when it restarts. It keeps only frameworks, advice and decisions, as files in `ai-engine/data`.
- **The Groq key stays in `ai-engine/.env`.** Never put it in the frontend.

### What exists today

| Feature | AI engine | Backend |
|---|---|---|
| Evaluate with the built-in checks | Yes | Yes, `/api/v1/proposal-evaluations`, saved in the database |
| Evaluate with a framework | Yes | **To build**, see [Backend and database](#backend-and-database) |
| Manage frameworks | Yes | **To build** |
| Advice for reviewers | Yes | **To build** |

The site already shows evaluations with the built-in checks. Extend this code instead of writing it again:

| Part | Where |
|---|---|
| Starts when a proposal is sent | `backend/src/proposal-evaluations/` |
| `GET /api/v1/proposal-evaluations/by-proposal/{proposalId}` | The latest evaluation, `204` when there is none |
| `POST /api/v1/proposal-evaluations/retry/{proposalId}` | Evaluate again after a failure |
| Calls and hook | `getAiEvaluation` in `frontend/src/features/analysis/api.js`, `useAiEvaluation` in `hooks/useAnalysis.js` |
| Card on the reviewer's Summary page | `AiEvaluationCard.jsx`. It knows only the form with `checks`, not the framework form |

Until the rest is built, you can develop against the engine directly. Set this in `ai-engine/.env` and restart it:

```
CORS_ORIGINS=http://localhost:5173
```

## Start the engine

```bash
cd ai-engine
.venv/bin/python -m uvicorn api:app --port 8000
```

`GET /health` answers `{"status": "healthy", "groq_configured": true}`. If `groq_configured` is false, `GROQ_API_KEY` is missing from `ai-engine/.env`. See [`ai-engine/README.md`](../ai-engine/README.md) for the installation.

## Endpoints

| Method and path | Purpose | Time |
|---|---|---|
| `POST /api/v1/evaluations` | Start an evaluation, answers `202` with an `id` | Immediate |
| `GET /api/v1/evaluations/{id}` | Status and result | Immediate |
| `POST /evaluate` | The same evaluation, but waits for the result. For the backend | Minutes |
| `POST /api/v1/documents/read` | Only the text and tables of a document, without AI | Seconds to minutes |
| `POST /api/v1/information/extract` | Only the details: organizer, budget, timeline... | Seconds to minutes |
| `GET /api/v1/frameworks` | List the frameworks | Immediate |
| `GET /api/v1/frameworks/default` | The default framework in use | Immediate |
| `POST /api/v1/frameworks/extract` | Create one from a guideline or instructions, with AI | Seconds to minutes |
| `POST /api/v1/frameworks/manual` | Create one from a form | Immediate |
| `GET /api/v1/frameworks/{id}` | The newest version | Immediate |
| `PUT /api/v1/frameworks/{id}` | Replace its content | Immediate |
| `POST /api/v1/frameworks/{id}/validate` | Check it again | Immediate |
| `POST /api/v1/frameworks/{id}/approve` | Approve it | Immediate |
| `POST /api/v1/frameworks/{id}/reject` | Reject it | Immediate |
| `POST /api/v1/advice` | Advise a reviewer on an evaluated proposal | Seconds to minutes |
| `GET /api/v1/advice/{case_id}` | The advice, and the decision if there is one | Immediate |
| `PUT /api/v1/advice/{case_id}/decision` | Save or correct the decision | Immediate |
| `GET /api/v1/advice/learning` | How often advice matches decisions | Immediate |

Uploads use `multipart/form-data` with the document in the field `file`, up to 50 MB. The engine accepts PDF, DOCX, PPTX, XLSX, HTML, TXT, CSV and images. The backend accepts only PDF, DOCX and PPTX.

## Evaluate a proposal

### 1. Start

`POST /api/v1/evaluations`

| Form field | Required | Value |
|---|---|---|
| `file` | Yes | The proposal |
| `evaluation_mode` | No | `default` or `custom`. Leave it out for the built-in yes/no checks |
| `framework_id` | With `custom` only | An approved framework |

```bash
curl -F file=@proposal.pdf -F evaluation_mode=default http://127.0.0.1:8000/api/v1/evaluations
```

```json
{
  "id": "0b0e5c5e-3f0c-4b55-9a39-0a4f1f0f7a11",
  "fileName": "proposal.pdf",
  "status": "processing",
  "information": null,
  "evaluation": null,
  "error": null,
  "createdAt": "2026-12-29T09:00:00Z",
  "finishedAt": null
}
```

### 2. Ask for the result

Call `GET /api/v1/evaluations/{id}` every 5 seconds until `status` is `completed` or `failed`. When it failed, `error` says why and can be shown to the user.

Evaluations run one at a time. A short proposal takes about 2 to 4 minutes with Groq's base limits, longer when others are waiting. Show that it is in progress and let the user leave the page.

The backend's `/api/v1/proposal-evaluations` works the same way and returns the same fields, so the same frontend code fits both.

### 3. Read the result

`evaluation` looks like this when a framework was used:

```json
{
  "overall_score": 32.0,
  "score_range": [30.0, 34.0],
  "recommendation": "not_recommended",
  "criteria": [
    {
      "id": "C001",
      "name": "Event objectives and relevance",
      "weight": 20.0,
      "required": true,
      "addressed": true,
      "score": 5.0,
      "max_score": 10,
      "pass_scores": [5, 5, 5, 5, 5],
      "weighted_score": 10.0,
      "reason": "The proposal lists clear objectives, but they are not quantified.",
      "evidence": [
        { "page": 2, "text": "Increase GrabRide bookings", "verified": true }
      ],
      "missing_information": ["Measurable targets"]
    }
  ],
  "warnings": [
    "Implementation and risk management: this criterion is required, but the proposal does not address it."
  ],
  "framework": {
    "framework_id": "FW-DEFAULT",
    "framework_name": "Default Event Proposal Evaluation",
    "framework_version": "1.1",
    "evaluation_mode": "default",
    "scoring_scale": 10,
    "scoring_method": "weighted",
    "final_evaluation_type": "both"
  }
}
```

| Field | How to use it |
|---|---|
| `overall_score` | Always out of 100, whatever the scale of the framework |
| `score_range` | Lowest and highest total over the AI's 5 answers. A wide range means the score is uncertain |
| `recommendation` | `recommended` from 75, `needs_revision` from 50, `not_recommended` below |
| `score`, `max_score` | The score of one criterion. Can end in .5 |
| `weighted_score` | How many of the 100 points this criterion adds |
| `weight` | `null` is possible when all criteria count equally |
| `evidence[].verified` | `false`: the quote was not found on that page. Mark it as unconfirmed |
| `warnings` | Written for the reviewer. Show all of them |

Without `evaluation_mode`, there is no `framework` field, and each criterion has `checks_met`, `checks_total` and `checks` instead of a score:

```json
{
  "id": "budget",
  "name": "Budget",
  "weight": 15.0,
  "checks_met": 1,
  "checks_total": 4,
  "checks": [
    {
      "check": "The proposal states the total cost of the event. Sponsorship package prices do not count.",
      "met": false,
      "yes_votes": 1,
      "total_votes": 5,
      "reason": "No total cost is stated.",
      "evidence": [],
      "improvement": "Add the total cost of the event."
    }
  ]
}
```

To tell them apart: `if (evaluation.framework)`.

`information` is the same in both cases. All of it is for staff only:

- `document_information`: `event_title`, `organizer`, `event_date`, `event_location`
- `proposal_information`: `background`, `justification`, `objectives`, `target_audience`, `activities`, `timeline`, `budget`, `expected_outcomes`, `risk_management`, `innovation`, `sustainability`
- `partnership_information`: what a deal is based on, see below
- `validation`: which required fields are missing, partial or unclear
- `alerts`: the same problems as sentences, with `type` `error` or `warning`

Every field in the first two has this form. `value` is text, a list of texts, or `null`:

```json
{
  "value": ["Venue: $2,000", "Food: $1,500"],
  "status": "found",
  "confidence": 0.95,
  "evidence": [{ "page": 3, "text": "Venue 2000" }]
}
```

`status` is `found`, `missing`, `partial` or `unclear`.

`partnership_information` has another form. It is `null` when it could not be read, and missing in evaluations saved before this was added, so check for both:

```json
{
  "event_type": "food_festival",
  "expected_attendance": { "value": 8000, "evidence": [{ "page": 2, "text": "8,000 visitors" }] },
  "cash_requested": { "value": 5000, "evidence": [{ "page": 4, "text": "$5,000" }] },
  "event_budget": { "value": null, "evidence": [] },
  "requested_support": ["cash", "ride_vouchers"],
  "benefits_for_grab": ["Logo on the main stage"]
}
```

Amounts are in US dollars. `null` means that the proposal does not say it: show "Not stated", never 0. `event_type` and `requested_support` use fixed values, listed at `/docs`, so give each a label. When a number could not be confirmed in the document, `alerts` has an item with that field name.

### What to show

| Situation | Show |
|---|---|
| `processing` | That it takes minutes and that they can leave the page |
| `failed` | `error` and a Retry button |
| `completed` | `overall_score` with its `score_range`, `recommendation`, the criteria with `reason`, and all `warnings` |
| Evidence | The quote and its page. Mark `verified: false` as not confirmed |
| Organizers | None of this. The score, warnings and advice are for staff |

## Evaluation frameworks

### Screens and calls

1. **Choose a mode.** `GET /api/v1/frameworks` lists all of them. Only those with an `approved_version` can be used.
2. **Create.** Send a file or instructions to `/extract`, or a form to `/manual`.
3. **Review.** Show the `framework`, with `validation.errors`, `validation.warnings` and `notes`.
4. **Edit.** `PUT` the whole content and show the new `validation`. Repeat until there are no errors.
5. **Approve.** `POST .../approve`. Turn the button off while `validation.valid` is false.
6. **Evaluate** with `evaluation_mode=custom` and the `framework_id`.

### Create

`POST /api/v1/frameworks/extract` takes form data: either `file` or `instructions` (up to 50,000 characters), and optionally `framework_name`.

`POST /api/v1/frameworks/manual` takes JSON:

```json
{
  "framework_name": "Sponsorship review",
  "purpose": "Choose sponsors",
  "scoring_scale": 10,
  "scoring_method": "weighted",
  "final_evaluation_type": "both",
  "scoring_rules": ["Proposals without a budget are refused."],
  "criteria": [
    {
      "name": "Brand fit",
      "description": "Match with the brand",
      "weight": 60,
      "instructions": "Compare the audiences",
      "required": true
    },
    { "name": "Budget", "weight": 40 }
  ]
}
```

| Field | Values |
|---|---|
| `scoring_scale` | 3, 4, 5, 10 or 100. The lowest score is always 1 |
| `scoring_method` | `weighted` (weights add up to 100), `points` (maximum points, any total) or `average` (no weights) |
| `final_evaluation_type` | `score`, `recommendation` or `both`: what the frontend should show. The API always returns both |
| `criteria` | 1 to 50 |

Both answer `201`, and `GET` and `PUT` answer with the same form:

```json
{
  "framework": {
    "framework_id": "FW-3F9A1C0B7D2E",
    "framework_name": "Sponsorship review",
    "framework_version": "1.0",
    "evaluation_mode": "custom",
    "source_type": "manual",
    "scoring_scale": 10,
    "scoring_method": "weighted",
    "total_weight": 100.0,
    "purpose": "Choose sponsors",
    "final_evaluation_type": "both",
    "status": "pending_review",
    "scoring_rules": ["Proposals without a budget are refused."],
    "criteria": [
      {
        "criterion_id": "C001",
        "name": "Brand fit",
        "description": "Match with the brand",
        "weight": 60.0,
        "instructions": "Compare the audiences",
        "required": true,
        "source_reference": null
      }
    ]
  },
  "validation": {
    "valid": true,
    "errors": [],
    "warnings": ["\"Budget\" has no description."]
  },
  "notes": []
}
```

(The second criterion and warning are left out here.)

- **A framework with errors is still saved**, as a `draft`. `201` does not mean that it is valid: read `validation.valid`.
- **`notes` are only in this answer.** `GET` does not return them again, so show them at once.
- After extraction, `source_reference` holds the page and quote for a criterion. `verified: false` means that the AI may have made it up.

### Edit

`PUT` replaces everything, with the same JSON as `/manual`. Send only the fields from that example, plus `criterion_id` and `source_reference` in each criterion to keep them. Other fields, such as `status`, are refused with `422`:

```js
const toInput = ({
  framework_name, purpose, scoring_scale, scoring_method,
  final_evaluation_type, scoring_rules, criteria,
}) => ({
  framework_name, purpose, scoring_scale, scoring_method,
  final_evaluation_type, scoring_rules, criteria,
});
```

### Status

| Status | Meaning | Possible actions |
|---|---|---|
| `draft` | Has errors | Edit, reject |
| `pending_review` | Valid | Edit, approve, reject |
| `approved` | In use | Edit, which starts a new version |
| `rejected` | Refused | Edit, which starts a new review |
| `archived` | Replaced by a newer version | None |

While version 1.1 is being edited, evaluations keep using the approved 1.0. The default framework, `FW-DEFAULT`, is changed in the same way.

## Advice for reviewers

**Only reviewers may see this.** It contains cash limits and decisions about other organizers. The engine has no login, so the backend must protect these routes with `@SignedIn('staff')`.

`POST /api/v1/advice` takes JSON:

| Field | Required | Value |
|---|---|---|
| `proposal_id` | Yes | Your id of the proposal. Its own earlier decisions are not used as examples |
| `information`, `evaluation` | Yes | Exactly as the evaluation returned them |
| `fit_score` | No | Fit with Grab, 0 to 100. Sets the cash limit. Do not send `overall_score` |
| `first_call` | No | `offer`, `counter` or `decline`: what the reviewer thought before seeing the advice |

It answers `201` with a case. Keep its `case_id`. Inside `advice`:

| Field | Meaning |
|---|---|
| `action`, `cash_amount`, `parts`, `duties`, `reason` | The suggestion. The names are those of `features/offers/model.js` |
| `strengths`, `risks`, `questions_for_organizer` | For the reviewer to check or ask |
| `based_on` | `past_decisions`, or `rules_only` when none was used. Show this |
| `lessons`, `similar_cases` | What was learned from which case |
| `approvals`, `special_requests`, `warnings` | What needs leadership, another team, or a second look |

```json
{
  "case_id": "CASE-818B067C2D94",
  "proposal_id": "27741607-0acc-421a-af2a-2b395077b72c",
  "event_title": "Riverside Food Weekend",
  "created_at": "2027-01-02T13:20:00Z",
  "profile": {
    "event_type": "food_festival",
    "expected_attendance": 8000,
    "cash_requested": 5000,
    "event_budget": null,
    "requested_support": ["cash", "ride_vouchers"],
    "benefits_for_grab": ["Logo on the main stage"],
    "target_audience": "Residents aged 18 to 35",
    "location": "Phnom Penh"
  },
  "quality_score": 72.0,
  "fit_score": null,
  "first_call": null,
  "advice": {
    "action": "counter",
    "cash_amount": 1500,
    "parts": ["ride"],
    "duties": ["only", "report"],
    "reason": "In a similar case the reviewer gave less cash and asked for exclusivity.",
    "strengths": ["Large audience that fits Grab."],
    "risks": ["The attendance has no source."],
    "questions_for_organizer": ["How did you estimate 8,000 visitors?"],
    "lessons": [{ "case_id": "CASE-3F9A1C0B7D2E", "lesson": "Exclusivity mattered more than a logo." }],
    "based_on": "past_decisions",
    "similar_cases": [],
    "cash_limit": 0,
    "approvals": ["There is no fit score yet, so any cash needs approval."],
    "special_requests": [],
    "warnings": []
  },
  "decision": null
}
```

(`similar_cases` is shortened here: each item has `case_id`, `event_title`, `similarity` from 0 to 1, `profile` and `decision`.)

**How to show it:** as a suggestion next to the reviewer's own form, never as a decision. Say whether it is based on past decisions, link the cases it used, and keep `approvals` and `warnings` visible. Ask for the reviewer's own view first and send it as `first_call`, so that you can see later how much the advice sways them.

**How it learns:** only from decisions that are sent back. Without the next call the AI learns nothing. Nothing is trained: each advice receives up to 5 similar past decisions.

`PUT /api/v1/advice/{case_id}/decision` saves what the reviewer decided:

```json
{
  "action": "counter",
  "cash_amount": 1500,
  "parts": ["ride"],
  "duties": ["only", "report"],
  "reasons": ["wants_exclusivity"],
  "note": "Exclusivity is worth more to us than a logo."
}
```

`reasons` needs at least one of `good_fit`, `cash_too_high`, `budget_unrealistic`, `wrong_audience`, `audience_too_small`, `poor_brand_fit`, `low_benefit_for_grab`, `missing_information`, `bad_timing`, `wants_exclusivity` or `other` (which needs a `note`). Tell reviewers not to name people in the note: it is sent to Groq with later proposals.

`422` means that the proposal has too few facts for advice, or that it was evaluated before the engine returned `partnership_information`. Evaluate it again in that case.

## Errors

Every error has a `message` that can be shown to the user:

```json
{ "detail": "Evaluation not found.", "message": "Evaluation not found." }
```

`detail` is the same text, or a list with one item per wrong field when the request is malformed.

| Status | Meaning |
|---|---|
| 400 | Wrong combination of fields, or an unsupported file type |
| 404 | No evaluation, framework or advice has this id, or the engine restarted and forgot the evaluation |
| 409 | The framework is not approved, or already approved or rejected |
| 413 | The file is larger than 50 MB |
| 422 | A field is not valid, the framework has errors, or the document is empty, unreadable or too long |
| 502 | Groq failed. The user can try again |
| 503 | The engine has no Groq key |

These are for starting an evaluation. If it fails later, `GET` still answers `200`, with `status: "failed"`.

## Frontend

The frontend standard is [`frontend-architecture.md`](frontend-architecture.md): calls go through `request` in the `api.js` of a feature. `request` already reads `message` from errors.

`VITE_API_URL` must include `/api/v1`: `http://localhost:3001/api/v1` for the backend, or `http://127.0.0.1:8000/api/v1` for the engine during development.

```js
// api.js. Against the backend the path is /proposal-evaluations
export function startEvaluation(file, { mode, frameworkId } = {}) {
  const body = new FormData();
  body.append('file', file);
  if (mode) body.append('evaluation_mode', mode);
  if (frameworkId) body.append('framework_id', frameworkId);
  return request('/evaluations', { method: 'POST', body });
}
export const getEvaluation = (id) =>
  request(`/evaluations/${encodeURIComponent(id)}`);
```

```js
// A hook, with TanStack Query
export const useEvaluation = (id) =>
  useQuery({
    queryKey: ['evaluation', id],
    queryFn: () => getEvaluation(id),
    enabled: Boolean(id),
    refetchInterval: (query) =>
      query.state.data?.status === 'processing' ? 5000 : false,
  });
```

**This is not the analysis that the frontend shows today.** `analysisSchema` in `src/features/analysis/schema.js` expects a score for the fit with Grab: exactly 4 criteria, a suggested offer and an `offer`, `counter` or `decline` action. The engine judges the quality of the proposal and returns none of that. Give its result a schema and place of its own, and do not use its score for the cash limit.

## Backend and database

The backend already has the table `proposal_evaluations`, with `information` and `evaluation` as `jsonb`. The framework report fits in `evaluation` without a change.

### Evaluate with a framework

1. Accept `evaluation_mode` and `framework_id` in `POST /proposal-evaluations`.
2. Pass them on in `AiEngineClient.evaluate`, which calls the engine's `/evaluate`. Keep using `/evaluate`, because the backend has its own queue.
3. Add the framework report to the `EngineResult` type. Its `evaluation` is one of the two forms above.
4. Pass on the engine's `400`, `404` and `409`. At the moment, every engine error becomes a failed evaluation.

Suggested new columns in `proposal_evaluations`, for filtering and history:

| Column | Type | Value |
|---|---|---|
| `evaluationMode` | `text`, nullable | `default`, `custom`, or `null` for the built-in checks |
| `frameworkId` | `text`, nullable | `evaluation.framework.framework_id` |
| `frameworkVersion` | `text`, nullable | `evaluation.framework.framework_version` |

### Manage frameworks

Add a `frameworks` module that passes each `/api/v1/frameworks` request on to the engine:

- Protect it with `@SignedIn('staff')` from `src/identity/access.ts`, so that organizers cannot approve, reject or edit a framework.
- The engine does not know who owns a framework. Save that in a table and check it on every request:

| Column of `evaluation_frameworks` | Type | Value |
|---|---|---|
| `id` | `text`, primary key | `framework_id` from the engine |
| `createdBy` | `uuid` → `users.id` | Who created it |
| `approvedBy` | `uuid` → `users.id`, nullable | Who approved the version in use |
| `approvedAt` | `timestamptz`, nullable | When |
| `createdAt` | `timestamptz` | When it was created |

The engine keeps the content of the frameworks in `ai-engine/data/frameworks`. Back up that folder, and do not store a second copy of the content that could differ.

### Advice

Add routes that pass the advice requests on to the engine, for staff only. The backend already has what `POST /advice` needs: send the saved `information` and `evaluation`, and the id of the proposal as `proposal_id`.

Save which advice belongs to which proposal, because the engine cannot search by proposal:

| Column of `proposal_advice` | Type | Value |
|---|---|---|
| `caseId` | `text`, primary key | `case_id` from the engine |
| `proposalId` | `uuid` | The proposal |
| `evaluationId` | `uuid` → `proposal_evaluations.id` | The evaluation it was based on |
| `decidedBy` | `uuid` → `users.id`, nullable | Who decided |
| `createdAt` | `timestamptz` | When it was created |

When a reviewer sends an offer or declines, also send the decision to the engine. If that call fails, keep the reviewer's action and try the call again later.

The advice and decisions themselves stay in `ai-engine/data/advice`. Losing that folder means losing what the AI learned. The engine does not separate companies: the portal has more than one, so do not open advice to a second company before that is built, or it would see the decisions of the first.

### Rules for every new table

Follow the migration rules in [`agent.md`](../agent.md): create the entity, generate the migration, enable row level security on the new table, and add the grants and policies it needs.

## Limits

- Groq's base limits are 8,000 tokens per minute and 100 requests per day. One evaluation uses 7 requests (8 when the title or organizer is hard to find) and advice 1, so about 12 evaluations with advice fit in a day. A long document may be refused as too long.
- Run one engine process. Evaluations in progress are kept in its memory.
- Proposals and guidelines are sent to Groq. Check that this is allowed before you upload confidential documents.
