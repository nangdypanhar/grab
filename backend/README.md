# Grab Partner API

NestJS 12 (TypeScript, ESM) on PostgreSQL 17, with TypeORM. One application, two entry points: the API (`src/main.ts`) and the evaluation worker (`src/worker.ts`).

The plan, the schema and the REST contract are in [`../docs/backend-plan/`](../docs/backend-plan/A1-master-plan.md). Database rules and the migration workflow are in [`../agent.md`](../agent.md#backend-database-and-migrations).

## Set up

Node 24 or newer. `backend/` and `frontend/` are separate npm projects.

```bash
cd backend
npm install
cp .env.example .env     # skip this if you already have a .env: do not overwrite it
npm run db:up            # local PostgreSQL in Docker, port 5433
npm run migration:run
SEED_PASSWORD=choose-one npm run seed
npm run start:dev        # http://localhost:3001 with the PORT of .env.example
```

`backend/.env` decides which database every command uses. A variable set in the shell wins over the file. Check the destination before you migrate or seed: the seed creates accounts with the password that you give it, so do not run it against a shared database.

In PowerShell, set a variable for one session with `$env:SEED_PASSWORD = 'choose-one'`.

The seed makes two companies, safely repeatable:

| Portal | Administrator | Reviewer |
| --- | --- | --- |
| Grab (`localhost`) | `dara.k@example.com` | `maly.s@example.com` |
| Riverlight Events, fictional (`riverlight.localhost`) | `nita@riverlight.example` | `oudom@riverlight.example` |

and two organizers, `sari.vong@example.com` and `hello@golden-rice-events.example`.

### Switch between local and Supabase

Put both addresses in `backend/.env`, then change one word and restart the API:

```
DB_TARGET=local          # or supabase
DATABASE_URL=postgresql://postgres:1234@localhost:5433/grab-db
SUPABASE_DATABASE_URL=postgresql://...pooler.supabase.com:5432/postgres
```

The API and the CLI print the database they use. For one command only, in PowerShell: `$env:DB_TARGET='supabase'; npm run migration:show; Remove-Item Env:DB_TARGET`. The tests always stay local. Uploaded PDFs do not move with the switch: with `STORAGE_DRIVER=local` a row in Supabase points at a file on your own disk.

## Use it from the frontend

```bash
cd frontend
cp .env.example .env.development.local
npm run dev              # http://localhost:5173
```

Vite passes `/api` on to `http://localhost:3001`. Set `API_PROXY_TARGET` if the API listens elsewhere. Without `PORT` in `.env` it listens on 3000.

The portal is chosen by the `Host` of the request: open `http://localhost:5173` for Grab and `http://riverlight.localhost:5173` for Riverlight.

## Settings

Only the database and `JWT_SECRET` are required in development. `.env.example` lists every name.

| Name | Default | Meaning |
| --- | --- | --- |
| `DATABASE_URL` or `DB_*` | none | The migration connection: it owns the tables |
| `DATABASE_RUNTIME_URL` | `DATABASE_URL` | Restricted login of the API |
| `DATABASE_WORKER_URL` | the API's | Restricted login of the worker |
| `PORT` | 3000 | |
| `AI_ENGINE_URL` | `http://127.0.0.1:8000` | The `ai-engine` service behind `/api/v1/proposal-evaluations` |
| `PORTALS` | the localhost ports of Vite and the API | `host:port=company-slug`, comma separated. Required in production |
| `STORAGE_DRIVER` | `local` | `local` or `s3`. Required in production |
| `STORAGE_LOCAL_DIR` | `.storage` | Private folder for local PDFs |
| `S3_*` | none | Endpoint, region, bucket and key pair for `s3` |
| `JWT_SECRET` | none | Signs the session cookie, a JWT. The API and the worker do not start without it. Changing it signs everyone out |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | none | Optional: live discussion updates. Without them, open pages look for new messages every 10 seconds |
| `SESSION_TTL_HOURS` | 12 | |
| `COOKIE_SECURE` | on in production | |
| `TRUST_PROXY` | 0 | Number of reverse proxies in front of the API |
| `RATE_LIMIT` | 10 | Sign-in, registration, password and upload requests per minute |
| `MAIL_OUTBOX_DIR` | `.outbox` | Development only. Production sends no mail yet |
| `WORKER_COMPANY_IDS` | none | Companies that the worker works for |

## Mailed links

In development the mails are files in `MAIL_OUTBOX_DIR`. Each link opens on the portal that asked for it and works once.

| Link | Lifetime | Condition |
| --- | --- | --- |
| `/invitation?token=…` | 7 days | Only with the invited email, on the portal of the inviting company |
| `/reset-password?token=…` | 1 hour | Using it ends every session of the account |

## Company configuration

`POST /api/v1/company/config-versions` takes `{ "baseVersion": n, "config": … }`. Products are chosen from `cash`, `ride`, `food`, `express`, `app`, duties from `logo`, `social`, `booth`, `mc`, `only`, `codes`, `report`. Criterion weights add up to 100. The two seeded configurations are in `src/company-config/defaults.ts`.

Accepted: a company that gives rides only.

```json
{
  "criteria": [{ "id": "audience", "name": "Audience fit", "weight": 100 }],
  "products": [{ "key": "ride", "name": "Night Rides", "defaultValue": 500, "defaultTerms": "250 rides at 50% off" }],
  "duties": [],
  "policy": { "currency": "USD", "maxValue": 5000, "cash": { "sendsEnabled": false, "tiers": [] } }
}
```

Accepted: two criteria and cash tiers, still switched off.

```json
{
  "criteria": [
    { "id": "audience", "name": "Audience fit", "weight": 60 },
    { "id": "visibility", "name": "Brand visibility", "weight": 40 }
  ],
  "products": [
    { "key": "cash", "name": "Cash", "defaultValue": 1000, "defaultTerms": "Paid after the event" },
    { "key": "app", "name": "In-App Visibility", "defaultValue": 1000, "defaultTerms": "Banner, 2 days" }
  ],
  "duties": [{ "key": "logo", "text": "Show the logo at the venue" }],
  "policy": {
    "currency": "USD",
    "maxValue": 10000,
    "cash": { "sendsEnabled": false, "tiers": [{ "minScore": 0, "maxScore": 100, "limit": 0 }] }
  }
}
```

Rejected with `400`: the weights add up to 90 and `boat` is not a product.

```json
{
  "criteria": [{ "id": "audience", "name": "Audience fit", "weight": 90 }],
  "products": [{ "key": "boat", "name": "Boat", "defaultValue": 500, "defaultTerms": "" }],
  "duties": [],
  "policy": { "currency": "USD", "maxValue": 5000, "cash": { "sendsEnabled": false, "tiers": [] } }
}
```

## Database roles

Every query runs in a transaction as `grab_api` or `grab_worker`, with the company, the person and the role set for that transaction only. Row level security applies to both, so a query that forgets a filter still returns nothing from another company.

The connection that migrates owns the tables and can switch to those roles. For a deployment, give the running processes their own logins, which own nothing:

```bash
API_DB_PASSWORD=... WORKER_DB_PASSWORD=... npm run db:logins
```

Then point `DATABASE_RUNTIME_URL` and `DATABASE_WORKER_URL` at `grab_api_login` and `grab_worker_login`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run provision -- --slug s --name "N" --prefix XX --admin-email e --admin-name "A" [--dry-run]` | A new company with its first administrator and policy. If that email has an account that was never staff, its password and sessions are removed, and the owner uses "Forgot password" |
| `npm run staff:role -- --company grab --email e --role admin\|reviewer` | Change the role of a member of staff |
| `npm run documents:cleanup` | Remove uploads that failed or were deleted half way |
| `npm run worker` | The evaluation worker (see below) |

The API description is at `/api/v1/openapi.json` outside production.

## Tests

```bash
npm run lint
npm test                 # unit tests
npm run test:e2e         # needs npm run db:up
```

`test:e2e` drops and recreates the local database `grab_test` from the real migrations and connects like a deployment does, with a restricted login. It refuses any database that is not local and named `*_test`, whatever `.env` says. `TEST_DATABASE_URL` overrides the address.

The browser suite against the real API is in the frontend:

```bash
cd frontend
npm run test:e2e:live    # builds both, uses the local database grab_live and ports 3101 and 4175
```

## Evaluation: no AI is connected

No AI provider, model, key or SDK is part of this application. Nothing is sent outside, nothing is queued by an upload, and reviewers work by hand.

`src/evaluation/` holds what a future service has to satisfy: five interfaces with validated shapes (`contracts.ts`), synthetic examples (`examples.ts`), the checks on every output (`validate.ts`), a queue in `evaluation_runs` and a worker. The adapters that ship answer "unavailable". Deterministic ones exist only in `test/evaluation.e2e-spec.ts`.

| Error code | Meaning | Retried |
| --- | --- | --- |
| `unavailable` | No service is connected | no |
| `input_missing` | The PDF cannot be read from storage | no |
| `timeout` | Over 60 seconds for all five steps | up to 3 attempts |
| `invalid_output` | An output fails a check | up to 3 attempts |
| `provider_error` | Any other failure. The message is not stored | up to 3 attempts |
| `abandoned` | Workers stopped three times while holding the run | no |

The browser routes for analysis are not built (step 07B). Connecting a service means an implementation of `EvaluationAdapters`, those routes, and a decision on what proposal content may leave the system.

## Deploying: what is still open

Nothing here has been deployed. The steps for the person who deploys are in [docs/deployment-handoff.md](../docs/deployment-handoff.md). Before it is:

- Verify the database certificate (add Supabase's CA in `database.options.ts`) and use the restricted logins.
- Set `S3_SECRET_ACCESS_KEY` and check the upload limit of the project. The S3 driver has not been run against a hosted bucket.
- Prove that the bucket is private: in Supabase, Storage shows it without the "Public" label and no policy gives `anon` or `authenticated` access. Then upload a synthetic PDF through the API, open `<project>/storage/v1/object/public/<bucket>/<key>` without signing in, expect an error, and delete the upload.
- Keep `DATABASE_*`, `S3_*` and `OBSERVE_*` in the secret store of the host, never in the repository or in a `VITE_*` variable.
- Choose a mail provider. Until then, invitations and password links are not delivered in production.
- Registration does not verify the email address.
- Run the worker under a supervisor, once there is something for it to do.
- Route `/api` to this application before the catch-all of the frontend (`vercel.json` serves only the frontend). The frontend and the API have to share one origin, and the proxy has to keep `Host` or set `TRUST_PROXY`. Then check cookies, PDF download, a 10 MB upload and a direct page reload.
- Name who approves cash. Until then `policy.cash.sendsEnabled` stays `false` and cash offers are refused.

## Changing a live schema

Migrations are forward only in practice. `migration:revert` drops the tables of the step it undoes, with their data: use it on a development database only. To repair a shared database, add a new migration.
