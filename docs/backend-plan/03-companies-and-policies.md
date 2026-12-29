# 03 · Company management and versioned policies

[Master plan](A1-master-plan.md) · [Schema](schema.md#03--management-and-policy) · [API contract](api-contract.md) · Next [04](04-private-documents.md) or [05](05-proposals-and-events.md) once 04 passes

**Requires** 02. **Deliver** company provisioning, staff administration, account recovery and immutable company policy versions.

## Inspect first

Compare [People](../../frontend/src/features/identity/components/People.jsx), [identity adapter](../../frontend/src/features/identity/api.js), [Grab criteria](../../frontend/src/features/analysis/model.js), [offer catalog and rules](../../frontend/src/features/offers/model.js) and [partnership schemes](../partnership-schemes.md). Treat Grab's thresholds as demonstration values until confirmed.

## Implementation order

1. Add an operator-only provisioning command with a documented dry run or preview. Create a workspace, its first admin and initial configuration without introducing a public platform-admin API. Reuse this service in the seed command. Implement company read and admin update routes for the current workspace.
2. Add the [03 migration group](schema.md#03--management-and-policy). Implement the People endpoints from the [contract](api-contract.md). Scope directory queries, invitations and access changes to the current company. Keep the last active admin protected under concurrent updates. Disable only the targeted membership, preserving that person's other workspaces.
3. Implement invitation acceptance and password recovery using the selected provider. Document callback URLs, expiration, single-use redemption, verified invite email and workspace matching. Keep responses generic. Use a local test inbox or provider test adapter in automated tests. Keep external mail disabled for seeded accounts. If completion needs a new React screen, add the route, adapter and error states together.
4. Adjust live People controls for admin-only access. Keep invitations separate from active memberships. Show pending invitations without an account access toggle. Hide demo-only organizer account controls and preserve the mock screen. Add a tested admin-only way to manage staff roles through the service or operator command.
5. Build `company-config/` with a versioned schema, publication service and staff read endpoints. Validate unique stable IDs, positive criterion weights totaling 100, allowed product and duty keys, money ranges and non-overlapping policy tiers. Serialize publications using `baseVersion`. Never rewrite prior snapshots.
6. Seed Grab version 1 using the existing four criteria at 30, 25, 20 and 25 points. Include the existing product and duty keys and demo approval rules with unconfirmed cash sends disabled. Give Riverlight a visibly different set of weights and product selection. Keep demo fixtures separate from backend seed dependencies.
7. Document the configuration JSON with two valid examples and a rejected one. Provide tested methods for 06 to resolve the outgoing policy and for 07 to load an exact historical version. Leave a general-purpose configuration editor for later.

## Exit checks

- [ ] An admin can manage only their company's staff, publish configuration and read history. A reviewer can read the applicable policy and cannot administer it. An organizer cannot inspect either staff or policy.
- [ ] Invitation replay, wrong email, expired recovery and cross-company access changes fail. Removing access in Grab preserves a separate Riverlight membership. Competing changes cannot remove both last admins.
- [ ] Concurrent publication from the same base produces one new version and one conflict. Version 1 remains readable. Invalid weights and products fail without a partial update.
- [ ] Repeated provisioning or seeding cannot overwrite company edits. Document local mail verification, migration status and remaining hosted checks in the master plan.
