# 01 · Establish the API baseline

[Master plan](A1-master-plan.md) · [API contract](api-contract.md) · [Schema](schema.md) · Next [02](02-identity-and-tenancy.md)

**Requires** the current checkout. **Deliver** a testable NestJS HTTP boundary, OpenAPI output and a working local path from Vite to Nest. No feature entities or migrations belong here.

## Inspect first

- [Backend entry point](../../backend/src/main.ts), [root module](../../backend/src/app.module.ts), [database options](../../backend/src/database/database.options.ts), [existing e2e test](../../backend/test/app.e2e-spec.ts) and both package manifests.
- [HTTP client](../../frontend/src/shared/api/client.js), [mode switch](../../frontend/src/shared/api/mode.js), [Vite config](../../frontend/vite.config.js) and [deployment rewrites](../../vercel.json).

## Implementation order

1. Record branch, tool versions, baseline test results, existing test failures and any differences from the master plan. Check installed NestJS-compatible validation and Swagger packages before adding dependencies. Keep the existing Express adapter, TypeORM, config, Vitest and Observe wiring.
2. Extract reusable HTTP configuration so the actual server and Supertest application run the same prefix, validation and error handling. Keep the starter `GET /` working via a prefix exclusion or migrate its tests explicitly. Add `GET /api/v1/health` with a small non-sensitive response.
3. Preserve the existing ignored `backend/.env`. Its `DATABASE_URL` currently points at Supabase and takes precedence over `DB_*`. Do not copy the example over it. Provide a separate test connection and check the effective target before running integration tests. Document trusted frontend origins and runtime versus migration connections. Validate the S3 key pair only in hosted storage mode. No AI credentials are required. Keep secrets and private document data out of errors and logs.
4. Add shared input validation, a stable error response and OpenAPI generation. Expose `/api/v1/openapi.json` in development, include cookie authentication and standard error examples, and test the document. Register actual endpoints as each later step lands. Avoid advertising unfinished paths.
5. Proxy `/api` from local Vite to Nest, preserving the prefix. The checked environment has no `PORT` override, so [main.ts](../../backend/src/main.ts) defaults to 3000. The example sets 3001. Match the actual listening port and document the override. Keep mock mode as the frontend default. Document the live local variables without committing `.env` files. Reserve production routing for 08 once a real target exists.
6. Document local commands in `backend/README.md`. Include which npm project to run each command from. Add focused HTTP tests and run the [shared checks](08-verification-and-handoff.md#command-reference).

## Exit checks

- [ ] Backend build, lint, unit and applicable integration tests pass, including the existing starter behavior or its documented replacement.
- [ ] Direct and proxied `GET /api/v1/health` both return JSON. An unknown API path returns a JSON error instead of the SPA shell.
- [ ] The OpenAPI document parses, includes health and does not expose credentials. An HTTP test verifies the common error envelope.
- [ ] Mock frontend still builds, passes import boundaries and opens without Nest. No global flip to live mode.

Record the actual API port, URLs, setup changes and test results in the master plan. Hand off to 02.
