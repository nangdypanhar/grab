# Document Extraction Engine

Reads an event or partnership proposal, extracts its key information, and scores it out of 100 with suggestions for improvement.

## How it works

| Step | Package | What it does | Where it runs |
|---|---|---|---|
| 1 | `document_reader` | Reads text and tables with Docling, using RapidOCR for scanned content | Your computer |
| 2 | `information_extractor` | Extracts details such as the organizer, objectives and budget, then flags anything missing or unclear | Groq API |
| 3 | `proposal_evaluator` | Answers yes/no checks about the proposal and calculates a score | Groq API, with the score calculated in Python |

`evaluation_framework_engine` manages the evaluation frameworks that step 3 can score against (see [Evaluation frameworks](#evaluation-frameworks)).

`reviewer_advisor` advises reviewers on an evaluated proposal and learns from their decisions (see [Advice for reviewers](#advice-for-reviewers)).

`pipeline.py` runs all three steps from the terminal, and `api.py` serves them to the NestJS backend. Step 3 scores the original document text, not the output of step 2.

> **Privacy:** steps 2 and 3 send the proposal's text to Groq's API, and extracting a framework sends the guideline. Advice sends the facts of the proposal and the terms, reasons and notes of similar past decisions, without event titles or the organizer field. Check that this is allowed before using a confidential document.

## Setup

You need Python 3.12 (the version this project has been used with) and a Groq API key.

1. Create a virtual environment and install the dependencies:

   ```bash
   python3.12 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and set your key:

   ```
   GROQ_API_KEY=your-key-here
   GROQ_MODEL=openai/gpt-oss-120b
   ```

   `GROQ_MODEL` is optional and defaults to the value shown. `FRAMEWORKS_DIR` is optional too: the folder where evaluation frameworks are saved, `data/frameworks` by default. Never share or commit `.env`.

### Models and rate limits

The model must support strict structured outputs, see [Groq's list](https://console.groq.com/docs/structured-outputs#supported-models).

One evaluation sends 7 requests, each with the full text of the proposal: 2 for step 2 and 5 for step 3. When the title or organizer is not found, step 2 asks once more. Advice sends 1 more, without the full text. They are sent one at a time, and when a rate limit is reached the engine waits as long as Groq asks. With the base limits (8,000 tokens per minute, 100 requests and 200,000 tokens per day) an evaluation can take several minutes, about 14 fit in a day at most, and a long document may be refused as too long. See your [limits](https://console.groq.com/settings/limits), and raise them or lower `PASSES` if this is a problem.

Docling may download its models the first time it runs, so the first run can take longer and needs an internet connection.

## Run the API for the backend

```bash
python -m uvicorn api:app --port 8000
```

| Endpoint | Purpose |
|---|---|
| `GET /health` | Health check, and whether the Groq key is set |
| `POST /api/v1/evaluations` | Start an evaluation in the background, then read it with `GET /api/v1/evaluations/{id}` |
| `POST /api/v1/documents/read` | Step 1 only |
| `POST /api/v1/information/extract` | Steps 1 and 2 only |
| `POST /evaluate` | Upload a document (field `file`, up to 50 MB) and get `information` (step 2) and `evaluation` (step 3) as JSON. Optional fields: `evaluation_mode` and `framework_id` |
| `/api/v1/frameworks/...` | Manage evaluation frameworks, see below |
| `/api/v1/advice/...` | Advice for reviewers and their decisions, see below |

The guide for frontend and backend developers is [`docs/ai-engine-api.md`](../docs/ai-engine-api.md).

It saves evaluation frameworks, advice and decisions to disk, but no proposals or evaluations. It has no authentication, so do not expose it to the internet: only the backend should reach it.

## Evaluate a proposal from the terminal

From the project folder, with the virtual environment active:

```bash
python pipeline.py ../docs/sample-proposals/Chip-Mong-Retail-x-Grab-Partnership-Proposal.pdf
```

Put quotes around file names that contain spaces or parentheses.

The terminal shows the score, the recommendation, every check, and any warnings. The full results are saved to:

| File | Contents |
|---|---|
| `output/proposal_information.json` | Extracted fields with status, confidence and page evidence, plus validation results and alerts |
| `output/proposal_evaluation.json` | Score, score range, recommendation, and the votes, reasons and quotes for each check |

**Each run overwrites both files.** Copy them elsewhere first if you want to keep them.

## Advice for reviewers

After an evaluation, `reviewer_advisor` suggests what the reviewer could do: `offer`, `counter` or `decline`, with terms, risks and questions for the organizer. The model is not trained. It learns because each request includes up to 5 similar past decisions, so a saved decision counts from the next proposal on.

1. `POST /api/v1/advice` with the `information` and `evaluation` of a proposal. Python picks the similar cases (`similarity.py`), Groq writes the advice, and Python checks it against Grab's rules (`rules.py`).
2. The reviewer decides. `PUT /api/v1/advice/{case_id}/decision` saves the terms and at least one reason.
3. `GET /api/v1/advice/learning` shows how often the advice matches the decisions, and patterns that repeat.

- Advice never changes the score, and the score does not set the cash limit. That needs a `fit_score`, which nothing calculates yet; without it, any cash is marked as needing approval.
- Cases are compared by event type, attendance, cash, kind of support and audience. Below 0.5 they are not used.
- `match_rate` must be higher than `baseline_rate` (always guessing the most common decision) before the advice can be called useful.
- Each case is one file in `data/advice` (`ADVICE_DIR`). Back it up: it is what the AI has learned. Delete a file to make it forget that decision.

## Evaluation frameworks

`POST /evaluate` scores a proposal in one of three ways:

| `evaluation_mode` | `framework_id` | What happens |
|---|---|---|
| not sent | not sent | The built-in yes/no checks (see [Scoring](#scoring)) |
| `default` | not sent | Each criterion of the default framework gets a score from 1 to 10 |
| `custom` | required | Each criterion of that approved framework gets a score on its own scale |

### Workflow

1. Create a framework from a guideline document, written instructions, or criteria entered by hand. All three become the same format.
2. The answer contains the `framework`, its `validation` (`errors` block approval, `warnings` do not) and `notes` about anything unclear. Nothing missing is filled in: a weight that the guideline does not give stays `null`.
3. Show it to the user. Save their changes with `PUT`, as often as needed.
4. Approve it. Only approved frameworks can be used to evaluate.

| Status | Meaning |
|---|---|
| `draft` | Has errors |
| `pending_review` | Valid, waiting for a decision |
| `approved` | Used for evaluations |
| `rejected` | Refused. Edit it to start a new review |
| `archived` | Replaced by a newer approved version |

Editing an approved framework creates a new version (1.0, 1.1...). The approved version stays in use until the new one is approved. The default framework works the same way, with the id `FW-DEFAULT`, so it can be changed without touching code.

### Endpoints

All are under `/api/v1/frameworks`. Try them at <http://127.0.0.1:8000/docs>.

| Endpoint | Purpose |
|---|---|
| `GET` (no path) | List all frameworks |
| `GET /default` | The default framework in use |
| `POST /extract` | Form data: either `file` or `instructions`, and optionally `framework_name`. Uses Groq |
| `POST /manual` | Create a framework from JSON, without Groq |
| `GET /{framework_id}` | The newest version |
| `PUT /{framework_id}` | Replace the content, same JSON as `/manual` |
| `POST /{framework_id}/validate` | Check it again |
| `POST /{framework_id}/approve` | Approve it |
| `POST /{framework_id}/reject` | Reject it |

| Error | Reason |
|---|---|
| 400 | Wrong combination of fields, or an unsupported file type |
| 404 | No framework has this id |
| 409 | Not approved, or already approved, rejected or archived |
| 413 | The file is larger than 50 MB |
| 422 | Invalid framework or fields, or an unreadable or empty document |
| 502, 503 | Groq failed, or its key is not set |

### Example

```bash
curl -X POST http://127.0.0.1:8000/api/v1/frameworks/manual \
  -H 'Content-Type: application/json' -d '{
    "framework_name": "Sponsorship review",
    "scoring_scale": 10,
    "scoring_method": "weighted",
    "criteria": [
      {"name": "Brand fit", "weight": 60, "description": "Match with the brand", "instructions": "Compare the audiences"},
      {"name": "Budget", "weight": "40%", "required": true}
    ]
  }'
```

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
    "purpose": null,
    "final_evaluation_type": "both",
    "status": "pending_review",
    "scoring_rules": [],
    "criteria": [
      {
        "criterion_id": "C001",
        "name": "Brand fit",
        "description": "Match with the brand",
        "weight": 60.0,
        "instructions": "Compare the audiences",
        "required": false,
        "source_reference": null
      },
      "..."
    ]
  },
  "validation": {
    "valid": true,
    "errors": [],
    "warnings": ["\"Budget\" has no description.", "\"Budget\" has no scoring instructions."]
  },
  "notes": []
}
```

```bash
curl -F file=@guideline.pdf http://127.0.0.1:8000/api/v1/frameworks/extract
curl -X POST http://127.0.0.1:8000/api/v1/frameworks/FW-3F9A1C0B7D2E/approve
curl -F file=@proposal.pdf -F evaluation_mode=custom -F framework_id=FW-3F9A1C0B7D2E http://127.0.0.1:8000/evaluate
```

`PUT` accepts only the fields a user can edit: `framework_name`, `purpose`, `scoring_scale`, `scoring_method`, `final_evaluation_type`, `scoring_rules` and `criteria`. Leave out the others, such as `status`, or the request is refused.

### Scoring with a framework

Groq scores every criterion 5 times and the median is used. Python calculates the total out of 100: each criterion adds its share of the weight × score ÷ scale. The recommendation uses the same thresholds as the yes/no checks.

| `scoring_method` | Weights |
|---|---|
| `weighted` | Percentages that add up to 100 |
| `points` | The maximum points of each criterion, with any total |
| `average` | Not used, every criterion counts the same |

- Supported scales are 3, 4, 5, 10 and 100, and the lowest score is always 1. A proposal that addresses nothing therefore still gets 10 out of 100 on a scale of 10.
- A `required` criterion that the proposal does not address gives a warning. It does not change the score or recommendation.
- `final_evaluation_type` (`score`, `recommendation` or `both`) is repeated in the report for the frontend to decide what to show. The report always contains both.
- In the report, `criteria` have `score`, `max_score`, `pass_scores`, `weighted_score`, `reason`, `evidence` and `missing_information` instead of `checks`, and `framework` says which version was used.

### Connecting the frontend

The browser must not call this service directly, because it has no authentication. The NestJS backend has to pass the framework requests on, check who may edit and approve, and send `evaluation_mode` and `framework_id` with the proposal. That part is not built yet.

### Storage

Each version is one JSON file, `data/frameworks/<framework_id>/<version>.json`. This suits development with one running engine. Frameworks have no owner, are not in the database backups, and are lost if the disk is not kept. To move to a database, replace `FrameworkStorage` in `services/framework_storage.py`.

### How the default framework scores

Each criterion in `default_framework.json` describes what earns 1, 3, 5, 7 and 9, so that the AI does not decide for itself what a 6 means. Do the same in your own frameworks: put the levels in `instructions`. When you change what a score means, raise `framework_version` too.

The levels are a draft that Grab's reviewers have not confirmed yet.

`python check_scoring.py` tests them with the real AI. It scores a strong, made-up proposal, then copies with one part taken out, and reports scores that do not drop, scores that move without a reason, and scores that differ between the passes. It sends 25 requests, a quarter of the daily base limit; `python check_scoring.py budget` sends 10. It cannot show whether scores match what reviewers would give: for that, compare them with proposals that reviewers scored.

## Scoring

These are the built-in yes/no checks, used when no framework is chosen.


| Criterion | Weight | Checks |
|---|---|---|
| Clear objectives | 15 | 3 |
| Relevance and need | 15 | 4 |
| Activities and feasibility | 20 | 4 |
| Budget | 15 | 4 |
| Expected impact | 15 | 3 |
| Risk management | 10 | 3 |
| Sustainability | 10 | 3 |

Within a criterion, each check is worth an equal share of the weight.

| Score | Recommendation |
|---|---|
| 75 or more | `recommended` |
| 50 to below 75 | `needs_revision` |
| Below 50 | `not_recommended` |

Groq answers every check 5 times and the majority answer is used. At least 3 of the 5 passes must succeed.

The report warns you to check an item yourself when:

- the passes disagreed on the answer
- no quote supporting a "yes" could be found on the page it cites
- the disputed checks could change the recommendation

The checks ask whether something is *stated* in the proposal, not whether it is good. Treat the score as a guide for a human reviewer, not a final decision.

### Changing the criteria

- **Criteria, checks and weights:** `DEFAULT_CRITERIA` in `proposal_evaluator/criteria.py`. Weights do not have to add up to 100.
- **Score thresholds:** `RECOMMENDATIONS` in `proposal_evaluator/scoring.py`.
- **Number of passes:** `PASSES` in `proposal_evaluator/evaluator.py`. Keep it odd to avoid ties.

The default criteria are written for event proposals, so some checks may not suit other kinds of proposal.

## Extraction-only API

`document_reader` also has a web API that runs **step 1 only**. It does not extract proposal details or produce a score.

```bash
python -m uvicorn document_reader.main:app --reload
```

Open <http://127.0.0.1:8000/docs> to try it in the browser, or upload a file from another terminal:

```bash
curl -F file=@../docs/sample-proposals/Chip-Mong-Retail-x-Grab-Partnership-Proposal.pdf http://127.0.0.1:8000/extract
```

| Endpoint | Purpose |
|---|---|
| `GET /` | Service name and version |
| `GET /health` | Health check |
| `POST /extract` | Upload a document (up to 50 MB) and get its text and tables as JSON |

Each result is also saved as `outputs/<document_id>.json`. The uploaded file is deleted after processing.

The API accepts files with these extensions: PDF, DOCX, PPTX, XLSX, HTML, HTM, TXT, CSV, PNG, JPG, JPEG, TIFF and BMP. OCR and table settings are configured specifically for PDFs.

## Try step 2 with sample data

This runs the information extractor on a small built-in example. It calls the Groq API.

```bash
python -m information_extractor.test_engine2
```

## Tests

The tests use a fake Groq client, so they need no API key and send no requests.

```bash
pip install -r requirements-dev.txt
python -m pytest tests
```

## Troubleshooting

| Problem | What to do |
|---|---|
| `Groq API key is not configured` | Check that `.env` is in the project folder and contains `GROQ_API_KEY` |
| `ModuleNotFoundError` | Activate the virtual environment and run the command from the project folder |
| `Document not found` | Check the file name and put quotes around it |
| `Only N of 5 evaluation passes succeeded` | Read the last error in the message. If Groq is busy or rate limited, wait and try again |
| `No document content available` | No text could be read from the file. Check that it opens and is legible |

## Project structure

```
pipeline.py              Runs all three steps from the terminal
api.py                   Web API
api_schemas.py           What the API returns
evaluation_jobs.py       Evaluations that run in the background
requirements.txt         Python dependencies
document_reader/         Step 1: text, tables and OCR, plus the web API
information_extractor/   Step 2: extraction, validation and alerts
proposal_evaluator/      Step 3: criteria, AI checks and scoring
evaluation_framework_engine/   Frameworks: extraction, validation, approval, storage
tests/                   Automated tests
data/                    Saved evaluation frameworks
outputs/                 Results from the extraction API
uploads/                 Temporary files for the extraction API
```
