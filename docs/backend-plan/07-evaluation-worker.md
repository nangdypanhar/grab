# 07 · Background evaluation and AI team handoff

[Master plan](A1-master-plan.md) · [Schema](schema.md#07--evaluation-history-and-work-queue) · [API contract](api-contract.md#07--background-analysis) · Next [08](08-verification-and-handoff.md)

**Requires** the case and document services in 05 and the policy and offer integration in 06. **Deliver** 07A only for the current foundation. The AI API, provider, model, transport, OCR tooling and AI draft-offer feasibility are unconfirmed. Step 07B is a future integration proposal.

## Inspect first

Read [analysis API](../../frontend/src/features/analysis/api.js), [result schemas](../../frontend/src/features/analysis/schema.js), [hooks](../../frontend/src/features/analysis/hooks/useAnalysis.js), [rerun screen](../../frontend/src/app/screens/AnalysisScreen.jsx), [criterion rendering](../../frontend/src/features/analysis/components/AnalysisDetails.jsx) and [criteria and evidence rules](../../frontend/src/features/analysis/model.js).

## 07A · Internal interfaces and local worker

Create internal TypeScript interfaces and validated synthetic examples under `backend/src/evaluation/`. These are application responsibilities. The future AI team may implement several in one service or choose a different wire format. A shared run context carries the run ID, exact document version, policy version, evidence sequence and timeout. The worker opens a test PDF through the authorized document service. Never hand a vendor database or object-storage credentials.

| Internal interface | Test input | Example normalized output |
| --- | --- | --- |
| `PdfExtractor` | Authorized PDF stream and version | Page-numbered text and extraction warnings |
| `DocumentUnderstanding` | Extracted pages | Structured facts, missing fields and evidence keys linked to page and version |
| `ProposalEvaluator` | Facts and versioned scoring criteria | Per-criterion points or null, maximum, rationale and evidence keys, overall score or null |
| `AnalysisProvider` | Facts, evaluation and applicable policy | Recommendation, verdict, claims, risks, assumptions and supporting evidence |
| `OfferGenerator` | Evaluation, allowed products, duties and policy | Suggested draft terms or a documented absence of suggestion |

Provide deterministic synthetic adapters confined to isolated tests. Do not install a vendor SDK, require AI keys, choose an OCR engine, transmit proposal content externally or create production scores from fixtures. The normal API starts with AI disabled and manual review available. Do not enqueue jobs automatically on upload. Document the internal examples, errors and timeouts for teammates.

### Implementation order

1. Apply the [07 migration group](schema.md#07--evaluation-history-and-work-queue). Register a worker entry point that shares the NestJS modules and can run without an HTTP listener. Add a documented `npm run worker` script. Start with the run table as the queue to keep local infrastructure small.
2. Provide a service method exercised by the integration suite. Authorize staff and the proposal before queuing. Confirm the requested PDF is current. Capture its immutable reference, active configuration and newest evidence sequence on the server. Reject stale input. Coalesce equivalent active jobs, including simultaneous requests. Do not publish unconfirmed endpoints.
3. Claim work for one configured company in a short transaction. Use a row lock with `SKIP LOCKED`, attempt count, claim token and expiring lease. See [PostgreSQL locking clauses](https://www.postgresql.org/docs/17/sql-select.html#SQL-FOR-UPDATE-SHARE). Release the lock before reading storage or invoking providers. Use timeouts, bounded retries with backoff and recovery for abandoned work. Only a current claim may finalize. A slow worker whose lease expired must not overwrite a newer result.
4. Validate provider outputs before storing them. Check criterion IDs and maxima against the captured configuration, score range including zero, referenced pages and evidence keys, product keys and totals. Preserve the difference between missing data, a real zero and failure. Keep provider errors free of PDF text or secrets.
5. Complete the run and append its single internal event atomically through Proposals. Recheck the document and evidence sequence under the case lock. If input changed, keep the historical result marked stale. Prevent an older run finishing late from displacing a newer applicable result. Keep the captured configuration visible to reviewers. Re-evaluate outgoing offer policy at send time.
6. Test status and result access through internal services. Keep the real reviewer UI usable without a provider, show no synthetic results in live mode and preserve the existing frontend simulation in mock mode.

### Exit checks for 07A

- [ ] A synthetic run in an isolated test database traverses all five interfaces. Only an authorized reviewer can read the result. The database records one completion event.
- [ ] Verify score 0, null score, malformed evidence, invalid output, unavailable adapter, timeout, retry exhaustion, worker crash and restart. Two workers cannot publish two results for one run.
- [ ] Introduce a later document version via a test fixture while a run is active. Validate staleness, rerun and out-of-order completion without adding a discussion API. Publishing a new policy leaves the original run reproducible.
- [ ] Deny cross-tenant, cross-proposal and organizer status and result reads. Prove that forged browser results cannot become trusted events. Verify a manual offer still works when the worker is stopped.
- [ ] Starting Nest without any AI credentials works. The live manual journey sends no AI requests and queues no evaluation jobs. Record worker startup, migration, synthetic contract examples and the outstanding 07B decision in the master plan. Continue to 08.

## 07B · Future integration after the API is confirmed

This work is outside the current foundation. Before implementing it, obtain the agreed API documentation or sample request and response from the AI team. Record the service owner, authentication method, permissible data and retention, upload or text format, response timing, limits, cost, errors and whether suggestions are available. No real PDF should be used to discover an unknown service contract.

1. Map the confirmed service to the internal interfaces. Handle an absent suggestion. Keep human approval of each outgoing offer. Add contract tests with sanitized fixtures.
2. Agree on the [proposed browser API](api-contract.md#07--background-analysis) separately. If polling is adopted, update live `api.js`, hooks, Zod schemas, JSDoc and `AnalysisScreen.jsx` together. Resume from `activeRunId` on reload, stop on terminal state, refresh the proposal and remove the browser's duplicate event write.
3. Adapt the current four-criterion validator and index-based display to versioned criterion IDs, names and maxima. Verify the score breakdown, decline hints, failed requests and stale results. Permit manual drafting without AI.
4. Enable live controls only after the actual adapter, permissions, privacy rules, failure handling and end-to-end tests are verified. Keep this milestone distinct from 07A.
