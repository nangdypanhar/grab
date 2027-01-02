# Connect and deploy the AI engine

The steps to bring the engine's newer features into the system, for a developer or a coding agent. Read [`agent.md`](../agent.md) first. Fields, examples and tables are in [`ai-engine-api.md`](ai-engine-api.md); this file only gives the order, the decisions and how to check each step.

## State

| Feature | Engine | Backend | Frontend |
|---|---|---|---|
| Evaluation with yes/no checks | Done | Done | Done (`AiEvaluationCard`) |
| Evaluation with a framework | Done | To build | To build |
| Manage frameworks | Done | To build | To build |
| Advice for reviewers | Done | To build | To build |

## Ask the product owner first

Do not choose these yourself:

1. **Which scoring does the app use:** the yes/no checks, or the default framework? Its score levels are a draft that Grab's reviewers have not confirmed.
2. **Is Groq allowed to receive proposals,** and which plan is used? The base limits allow about 12 proposals a day.
3. **Where does the fit score come from?** Nothing calculates it. Without it, all cash in the advice needs approval. Do not send `overall_score` instead.

## Steps

Each step works without the next one. Finish and test it before you go on.

### 1. Run everything locally

Follow the quick start in `agent.md`, with `GROQ_API_KEY` in `ai-engine/.env` and `VITE_DATA_MODE=live` in `frontend/.env.development.local`.

**Done when** a proposal that an organizer sends has a score on the reviewer's Summary page. This takes 2 to 4 minutes.

### 2. Advice: backend

- Call the engine from `AiEngineClient`, next to `evaluate`.
- Create the table `proposal_advice` with its migration, row level security, grants and policies.
- Routes for `@SignedIn('staff')`: create the advice of a proposal, read it, save the decision. Check that the proposal belongs to the company of the user, as `documentOf` in `proposal-evaluations.service.ts` does.
- Use the newest completed evaluation. Without `information.partnership_information`, answer that the proposal has to be evaluated again.
- Pass on the engine's `message` for 404, 422, 502 and 503.

**Done when** e2e tests with a fake engine show that staff can create and read advice, an organizer gets `403`, and another company gets `404`.

### 3. Advice: frontend

- In `features/analysis`, for reviewers only. In live mode the staff-only route protects it. If you add it to the demo too, `viewFor` in `features/proposals/model.js` must remove it from what an organizer reads.
- Creating advice takes up to a minute or more: show progress, and the error with a retry.
- Show what [`ai-engine-api.md`](ai-engine-api.md#advice-for-reviewers) lists. The reviewer fills in the offer; do not send anything automatically.

**Done when** a reviewer sees the suggestion, its reasons and whether it used past decisions, and an organizer sees nothing of it.

### 4. Send decisions back

When a reviewer sends an offer or declines, save it with `PUT /api/v1/advice/{case_id}/decision`. Ask for at least one reason. **Without this step the AI learns nothing.** A failure here must not stop the offer.

**Done when** the advice for a second, similar proposal has `based_on: "past_decisions"` and names the first case.

### 5. Frameworks

Build the routes and screens in [`ai-engine-api.md`](ai-engine-api.md#evaluation-frameworks), then send `evaluation_mode` with each evaluation. `AiEvaluationCard` has to support both forms of `evaluation`: check `evaluation.framework`.

## Deploy

The steps are in [`deploy/README.md`](../deploy/README.md). For the engine:

1. Put `GROQ_API_KEY` in `deploy/.env` on the server. It replaces `GEMINI_API_KEY`. Without it, Docker Compose stops with an error before anything changes.
2. Run pending migrations yourself. The deployment stops when there are any.
3. Keep the volume `ai-data`. It holds the frameworks and what the AI learned. `docker compose down -v` deletes it.
4. Run one copy of the engine and one of the API. Their queues are in memory.

A push to `main` that changes `backend/`, `ai-engine/` or `deploy/` deploys by itself when `DEPLOY_ENABLED` is `true`. Work on a branch and open a pull request.

**Done when** `docker compose ps` says healthy for every service, and a proposal sent on the real site gets a score.

## Known problems

- **Budget scores can be wrong.** When a proposal lists the value of what it offers Grab, the AI may count it as the cost of the event. Chip Mong in `docs/sample-proposals` shows this.
- **Scores are not validated** against reviewers. Show them as a guide.
- **Rate limits.** When Groq's limit is used by something else at the same time, an evaluation can fail after several minutes. Retry works.
- **Companies are not separated in the advice.** The engine would show one company the decisions of another. Before a second company uses advice, add a company id to each case and filter by it in `AdviceService.create` and `learning`.
- **One backend e2e test can fail on a Mac:** "keeps a zero, a missing score and a failure apart" in `evaluation.e2e-spec.ts`. The clock of Docker can be a millisecond behind the clock of the Mac. It is not caused by the AI engine.
