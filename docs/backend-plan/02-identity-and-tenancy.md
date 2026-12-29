# 02 · Real sessions and tenant isolation

[Master plan](A1-master-plan.md) · [Schema](schema.md#02--identity-and-tenants) · [API contract](api-contract.md) · Next [03](03-companies-and-policies.md) and [04](04-private-documents.md)

**Requires** 01. **Deliver** an authenticated request context, working session and profile endpoints, two workspaces and repeatable isolation tests. Establish the access boundary before storing business data.

## Inspect first

Read [identity API](../../frontend/src/features/identity/api.js), [schemas](../../frontend/src/features/identity/schema.js), [session hooks](../../frontend/src/features/identity/hooks/useSession.js), [sign-in](../../frontend/src/features/identity/components/SignIn.jsx), [role layout](../../frontend/src/app/layouts/RoleLayout.jsx) and [the CLI data source](../../backend/src/database/data-source.ts).

## Implementation order

1. Record the selected identity provider and its local verification path. Supabase Auth is an option. The existing Supabase database URL and S3 access key ID do not configure user sign-in. Keep credentials separate. Use a provider interface for sign-in, verified identity and session revocation. Implement one working auth path including local sign-in with distinct accounts. Keep test doubles confined to tests. Do not issue a live session from a submitted email alone.
2. Create `identity/`, `companies/` and `memberships/` modules. Add the [02 migration group](schema.md#02--identity-and-tenants), a development seed command and restricted runtime credentials. Distinguish the migration connection from the API connection in configuration. Follow the [migration checklist](schema.md#change-the-schema-safely).
3. Resolve a workspace from a configured portal mapping. Bind the session to it. Test two distinct trusted hostnames and reject unknown hosts and mismatched sessions. Validate proxy forwarding against the actual deployment topology. A request body or arbitrary header cannot switch tenants.
4. Verify the session and current membership before authorizing staff actions. Expose a single request context containing account ID, company ID, role and capabilities. A public signup creates an organizer. Never promote through profile edits. Enforce server-side route permissions and the [database access rules](schema.md#access-rules) in a transaction-scoped repository helper.
5. Implement `GET/POST/DELETE /session`, organizer `POST /accounts` and `PATCH /account`. Set session expiry and revocation. Rotate on sign-in, use HttpOnly and explicit SameSite cookies with Secure in HTTPS deployments, and protect state-changing requests including multipart uploads against CSRF. Test the chosen protection with the shared browser client. Add rate limits on sensitive public routes. See [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [CSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).
6. Handle confirmation-required registration deliberately. Complete the provider flow before issuing a session. If completion is pending, update the live frontend contract and screen together. Align `companyId` and permissions with session parsing, including JSDoc. Keep the two existing React presentation roles. Clear tenant-specific cached reads on identity changes, including file and draft queries.
7. Seed Grab and a fictional company such as Riverlight Events. Add distinct admin and reviewer accounts to both, plus two external organizers. Use reproducible development-only credentials supplied by local configuration. Repeated seeds must preserve existing accounts and user edits. Document setup and fixture identifiers without logging passwords.

## Exit checks

- [ ] Anonymous `GET /session` returns JSON `null`. Valid sign-in, reload, profile editing and logout work. Expired, revoked and wrong-portal sessions cannot access protected data.
- [ ] Signup cannot create admin rights. Profile fields cannot alter ownership, company or membership. A staff revocation takes effect on the next request.
- [ ] Run real PostgreSQL tests using the runtime role. Cross-company reads and writes fail, missing context denies access, and a reused connection does not retain the previous company after commit or rollback.
- [ ] The migration is applied and listed. A second seed run leaves row counts stable. Cookie and CSRF checks cover the browser path.
- [ ] Record provider-specific external dependencies, local commands, safe account aliases and evidence in the master plan. Test protected APIs directly until the shared layout is ready in 05.
