# 08 · Verify the foundation and hand it over

[Master plan](A1-master-plan.md) · [Schema](schema.md) · [API contract](api-contract.md)

**Requires** 01–06 and 07A for foundation signoff. Step 07B remains unconfirmed and is excluded. Earlier agents should use this guide as they add each feature. **Deliver** a repeatable local setup, tested live flow, documented limitations and release evidence. No production deployment is implied.

## Command reference

Run commands from the indicated npm project. Check the current scripts and prerequisites before running them. Use a dedicated local test database with restricted runtime roles. The current `backend/.env` points to hosted Supabase. Explicitly select and verify an isolated test URL before running fixtures or migrations for automated tests. Keep production or shared data out of test setup. The root has no npm workspace.

**Backend** from `grab/backend/`, after setting up the selected development environment and applying the [migration procedure](schema.md#change-the-schema-safely).

```powershell
npm run build
npm run lint
npm test
npm run migration:show
npm run test:e2e
```

**Frontend** from `grab/frontend/`.

```powershell
npm run lint
npm test
npm run build
npm run test:e2e
```

The current [Playwright configuration](../../frontend/playwright.config.js) explicitly builds in mock mode. Its passing result proves demo compatibility. Live verification requires the separate suite below.

## Live browser suite

1. Introduce `frontend/playwright.live.config.js`, `frontend/tests/live/` and a `test:e2e:live` script when building 05. Keep the live test directory outside the mock test discovery path. Use an isolated port, actual Nest API and Vite proxy, `VITE_DATA_MODE=live` and `VITE_API_URL=/api`. Verify the response content type from the proxy before trying to sign in.
2. Document how to start the API with `npm run start:dev`, prepare the test-specific database and seed the accounts using the command added in 02. Give exact commands for the selected local auth and private storage adapters. Run the manual browser flow without any worker. For 07A's isolated synthetic tests only, start the worker separately using `npm run worker`. These seed, worker and live test commands are planned additions.
3. Use distinct browser contexts for organizer A, organizer B, Grab staff and Riverlight staff. Sign in with real test credentials through `/sign-in`. Never rely on mock role links, browser-injected session state or API response interception for the live acceptance flow.
4. Reuse the scenarios in [submission](../../frontend/tests/e2e/submission.spec.js) and [lifecycle](../../frontend/tests/e2e/lifecycle.spec.js) only where they fit the current scope. Use [the public sample PDF](../../frontend/public/samples/Riverside_Food_Night.pdf) or generated test data. Do not send private proposal documents to external providers.
5. Collect test-only IDs and the matching version, counts and response codes. Exclude passwords, session cookies, access keys, private PDFs and personal details from reports and traces. Record exact commands, dates, results and any skipped checks.

## Verification matrix

| Test | Evidence required |
| --- | --- |
| Fresh install and upgrade | Clean development database migrates in order. Upgrade from the prior group preserves seeded historical records. Running the seed twice leaves stable accounts and config. |
| API contract | OpenAPI includes all supported routes, authentication, validation, multipart, binary content and error bodies. Frontend schemas accept real responses. Deferred AI endpoints are absent. |
| Database access | Restricted API and worker roles, cross-company foreign keys, missing context and pool reuse tested with actual PostgreSQL. No tenant data accessible with another company's credentials. |
| Account and staff | Two companies, two organizers, separate memberships, revocation and invitations. Profile changes leave historical contacts untouched. |
| PDF and proposal | Draft replacement and failure recovery, exact size boundary, same bytes on reviewer download, one case on repeated submit, owner-only drafts and no hidden fields in organizer JSON. |
| Commercial outcome | With AI off, send and accept a manual offer. Reload both accounts. Verify change request, immutable v1, accepted v2, stale `409`, both decline paths and competing decisions. |
| AI infrastructure | Use synthetic providers only on an isolated database. Check isolation, single completion, evidence, stale rerun, crash recovery and distinction between missing, zero and failure. The live prototype runs without AI keys or external inference calls. |
| Browser regression | Mock suite and live suite pass independently. Live navigation does not call deferred endpoints. API errors are visible. A direct SPA page refresh works. |

## Setup and release checklist

- [ ] Replace starter-only instructions in `backend/README.md` and update the repository overview with the verified setup. Include Node version, separate npm installs, safe environment examples, database roles, local storage, provider setup, seeds, API and worker commands, docs URL and both test suites.
- [ ] Test setup from a clean authorized development environment. Confirm the CLI and app use the intended database with appropriate different privileges. Record migration names and `migration:show` results. Document a forward repair strategy and data-preserving rollback limitations.
- [ ] Check [the current deployment rewrites](../../vercel.json). When a deployment target is configured, route `/api` before the catch-all and verify JSON, private PDFs, cookie handling, upload size and direct page refresh. If no target exists, document the required routing and leave hosted verification explicitly open.
- [ ] Document outstanding deployment choices, including verified database TLS, protected secrets, private bucket access, account verification and mail delivery, worker supervision and approved cash rules. Do not claim production readiness solely from local tests.
- [ ] Record local PDF checks separately from the [hosted bucket check](04-private-documents.md#hosted-setup-checks). Verify private access, the current quota and project availability before a hosted demo. Never treat populated environment settings as hosted evidence.
- [ ] Confirm all deferred areas remain absent from the live backend. Preserve existing mock functionality. Link the synthetic interface examples and integration tests. List 07B as undecided.
- [ ] Update the master plan with evidence for every step. Clearly separate implemented behavior, synthetic providers, tests not run and externally blocked items. Never mark a failing step verified.
