# 04 · Private PDF storage

[Master plan](A1-master-plan.md) · [Schema](schema.md#04--private-uploads) · [API contract](api-contract.md) · Next [05](05-proposals-and-events.md)

**Requires** 02. **Deliver** owner-only uploads that survive a restart and can be safely attached to a proposal in 05. This step has no PDF extraction or AI dependencies.

## Inspect first

Read [the environment example](../../backend/.env.example), [document API](../../frontend/src/features/documents/api.js), [PDF checks](../../frontend/src/features/documents/model.js), [upload response schema](../../frontend/src/features/documents/schema.js) and [replacement behavior](../../frontend/src/features/proposals/components/NewProposal.jsx).

## Storage decision

**Use a private Supabase Storage bucket for the shared prototype.** The local backend already points at this project's S3-compatible endpoint. One NestJS adapter can serve the organizer, reviewer and later the authorized worker. Store only metadata and an opaque key in Postgres. For a demo confined to one laptop, a private directory or named Docker volume is sufficient.

| Option | Cost and constraints checked on 2026-12-27 | Use here |
| --- | --- | --- |
| [Supabase Free](https://supabase.com/pricing) | 1 GB of file storage. [Egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress) has separate monthly allowances of 5 GB uncached and 5 GB cached. Inactive free projects can pause after a week. | First choice for sharing the demo. Check usage and wake the project before a presentation. |
| [Local Docker volume](https://docs.docker.com/engine/storage/volumes/) | Uses the host's disk. Requires the host to be available. | Local development, tests and single-machine demos. Keep the API mount writable, the worker mount read-only and the web server unmounted. Use a separate volume from Postgres. |
| [Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/) | 10 GB-month of storage, 1 million Class A and 10 million Class B operations per month in the free tier. Free internet egress. [Subscription checkout](https://developers.cloudflare.com/r2/get-started/) and usage billing apply. | Reconsider if document volume or repeated downloads exceed the Supabase allowance. No second cloud provider is needed for the first milestone. |

For rough sizing, 1 GB holds about 100 files at the app's 10 MB ceiling or 200 files at 5 MB each before other usage. Count versions, abandoned uploads, previews, repeat downloads and worker reads. Reserve headroom and remove only verified unlinked test uploads. Keep the current 10,000,000-byte rule despite the higher [Supabase Free upload ceiling](https://supabase.com/docs/guides/storage/uploads/file-limits).

## Hosted setup checks

1. Inspect setting presence only. At review, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` and `S3_ACCESS_KEY_ID` were set. The bucket name matches `grab-storage` in the example. `S3_SECRET_ACCESS_KEY` was absent from the local file and shell. This is partial configuration. The remote bucket, credentials, plan and usage have not been verified.
2. Use the matching S3 secret from the project's secure configuration. If the existing secret cannot be recovered, arrange a new credential pair with the project owner without revoking an existing integration. Keep it in backend secrets only. Do not paste keys in a handoff, use a database password in their place or expose them through `VITE_*`.
3. Check that the selected [bucket is private](https://supabase.com/docs/guides/storage/buckets/fundamentals), has no broad read or write policies, and is appropriate for proposal PDFs. If a shared bucket is public or used by others, provision a dedicated private one instead of changing unrelated access. Restrict to `application/pdf` and the app's size cap where supported.
4. Use the endpoint and region given by Supabase with path-style S3 addressing. [Supabase S3 access keys](https://supabase.com/docs/guides/storage/s3/authentication) bypass Storage RLS across buckets. Enforce tenant, ownership and attachment access in Nest **before** any storage call. Resolve a key from an authorized database row. Never accept an object key from the browser. A company prefix is useful for organization only.
5. Select local or hosted storage explicitly. In hosted mode, report missing credentials before uploading. Never silently save to an ephemeral container. Local tests must work without Supabase secrets. No PDF is sent to an external AI service in this step.

## Implementation order

1. Add `documents/` and the [04 migration group](schema.md#04--private-uploads). Define a storage interface for writing, opening and deleting opaque keys. Implement Supabase S3 and a private filesystem adapter for repeatable tests. Keep files outside the frontend and public web root.
2. Implement multipart `POST /documents`. Require an authenticated organizer and exactly one `file`. Enforce the 10,000,000-byte limit while receiving it. Check file extension, actual content and PDF structure using a maintained parser with bounded resources. Do not trust MIME headers or a signature alone. Sanitize display names and generate storage keys on the server. See [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).
3. Bind the upload to its verified company and user. Ignore `audience` for authorization. Respond with only `{ id, name, size }` after the bytes and metadata are available. Define recovery for object-write failure, metadata failure and interrupted requests. Clean up only the specific orphaned key and keep a retry path for failed cleanup.
4. Stream authorized PDF bytes from `GET /documents/:id/content`. Set private cache controls, PDF content type and safe filename handling. Do not expose bucket paths, public links or long-lived signed URLs. Unattached uploads are owner-only, even for staff.
5. Implement `DELETE /documents/:id` for a removable owner upload. Use a row lock or guarded update to prevent a file in deletion from being attached concurrently. Perform storage I/O after the state transition and retry failures safely. In 05, extend the check to protect active drafts and every submitted version.
6. Supply an internal method that 05 can use inside its transaction to verify ownership, metadata and attachment eligibility. Document how to run both storage adapters and how to confirm a bucket is private. Keep real credentials out of examples.

## Exit checks

- [ ] Upload, restart and read a [sample PDF](../../frontend/public/samples/Riverside_Food_Night.pdf). Downloaded contents match the input. Only authenticated, authorized reads succeed.
- [ ] Exercise exactly 10,000,000 bytes and 10,000,001 bytes, empty or multiple files, malformed PDFs, forged content type, unsafe filenames and a forged audience.
- [ ] A different organizer, a staff member and another company's session cannot read, delete or claim an unsubmitted upload. The storage backend has no public read path.
- [ ] Force upload and delete failures. Recovery leaves no usable record for missing bytes. Retrying cleanup cannot remove a file that became linked.
- [ ] In hosted mode, use a synthetic PDF with a unique test key. Prove an unauthenticated direct download is denied, an authorized API round trip succeeds and the unlinked test object can be removed. If credentials are unavailable, report hosted verification as pending and run the full local suite.
- [ ] Record the migration, adapter tested, any unverified hosted behavior and attachment interface in the master plan.
