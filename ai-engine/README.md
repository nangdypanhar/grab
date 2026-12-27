# Document Extraction Engine

Reads an event or partnership proposal, extracts its key information, and scores it out of 100 with suggestions for improvement.

## How it works

| Step | Package | What it does | Where it runs |
|---|---|---|---|
| 1 | `document_reader` | Reads text and tables with Docling, using RapidOCR for scanned content | Your computer |
| 2 | `information_extractor` | Extracts details such as the organizer, objectives and budget, then flags anything missing or unclear | Gemini API |
| 3 | `proposal_evaluator` | Answers yes/no checks about the proposal and calculates a score | Gemini API, with the score calculated in Python |

`pipeline.py` runs all three steps from the terminal, and `api.py` serves them to the NestJS backend. Step 3 scores the original document text, not the output of step 2.

> **Privacy:** steps 2 and 3 send the proposal's text to Google's Gemini API. Check that this is allowed before using a confidential document.

## Setup

You need Python 3.12 (the version this project has been used with) and a Gemini API key.

1. Create a virtual environment and install the dependencies:

   ```bash
   python3.12 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and set your key:

   ```
   GEMINI_API_KEY=your-key-here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

   `GEMINI_MODEL` is optional and defaults to the value shown. Never share or commit `.env`.

Docling may download its models the first time it runs, so the first run can take longer and needs an internet connection.

## Run the API for the backend

```bash
python -m uvicorn api:app --port 8000
```

| Endpoint | Purpose |
|---|---|
| `GET /health` | Health check, and whether the Gemini key is set |
| `POST /evaluate` | Upload a document (field `file`, up to 50 MB) and get `information` (step 2) and `evaluation` (step 3) as JSON |

It saves nothing to disk. It has no authentication, so do not expose it to the internet: only the backend should reach it.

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

## Scoring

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

Gemini answers every check 5 times and the majority answer is used. At least 3 of the 5 passes must succeed.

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

This runs the information extractor on a small built-in example. It calls the Gemini API.

```bash
python -m information_extractor.test_engine2
```

## Troubleshooting

| Problem | What to do |
|---|---|
| `Gemini API key is not configured` | Check that `.env` is in the project folder and contains `GEMINI_API_KEY` |
| `ModuleNotFoundError` | Activate the virtual environment and run the command from the project folder |
| `Document not found` | Check the file name and put quotes around it |
| `Only N of 5 evaluation passes succeeded` | Read the last error in the message. If Gemini is busy or rate limited, wait and try again |
| `No document content available` | No text could be read from the file. Check that it opens and is legible |

## Project structure

```
pipeline.py              Runs all three steps from the terminal
api.py                   Web API used by the NestJS backend
requirements.txt         Python dependencies
document_reader/         Step 1: text, tables and OCR, plus the web API
information_extractor/   Step 2: extraction, validation and alerts
proposal_evaluator/      Step 3: criteria, AI checks and scoring
outputs/                 Results from the extraction API
uploads/                 Temporary files for the extraction API
```
