# Deployment handoff

For the person who deploys the Grab Partnership portal. **It has never been deployed.** The steps below come from the code and local tests; anything about a hosting service is something to check, not something proven.

Settings are described in [backend/README.md](../backend/README.md#settings). This page is the order of work.

## Fix or accept before it is public

| Problem | Effect | What to do |
| --- | --- | --- |
| No mail provider | Invitations and password links are not sent | Choose one, or use the workaround in step 4 |
| The Supabase database holds development accounts with a weak shared password, two of them administrators | Anyone who knows the addresses can sign in as administrator | Before deploying on this database, set new passwords for them or deactivate them, or use a fresh project |
| Registration does not verify email addresses | Someone can register with another person's address | Accept for a pilot, or build verification |
| The database certificate is not verified | The connection is encrypted, but the server is not authenticated | Pass Supabase's CA as `ca` in `backend/src/database/database.options.ts` |
| The S3 storage driver has not run against a real bucket | Uploads may fail | Test in step 6 |

## What runs

| Part | Where it can run | Needed |
| --- | --- | --- |
| Frontend: static files (`frontend/dist`) | Vercel (`vercel.json` is ready for the frontend only) | Yes |
| API: NestJS, Node 24 or newer | A host that keeps a process running. Not a serverless function | Yes |
| PostgreSQL | Supabase | Yes |
| Private file storage | Supabase Storage through its S3 interface | Yes |
| AI engine: Python 3.12, `ai-engine/` | A private host with enough memory for Docling and Torch | Yes, for the AI evaluation on the reviewer's Summary page. Everything else works without it |
| Evaluation worker | Next to the API | No. It has no AI service connected |

Run **one API instance**. The evaluation queue and the rate limits live in memory, and a restart marks unfinished evaluations as failed.

The browser must see the frontend and the API on **one address**: `/api` is passed on to the API.

## 1. Settings of the API

Set these in the host's secret store. Never put them in the repository or in a `VITE_*` variable.

| Name | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Supabase session pooler address (port 5432), the owner of the tables |
| `DATABASE_RUNTIME_URL` | The restricted login from step 3 |
| `JWT_SECRET` | A new random value: `openssl rand -base64 32`. Do not reuse a development one |
| `PORTALS` | `your.domain=grab`. The host the browser shows, without `https://` |
| `TRUST_PROXY` | Number of proxies in front of the API |
| `STORAGE_DRIVER` | `s3`. Local files are lost when the host is replaced |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | From Supabase Storage. The bucket is private |
| `PORT` | Usually set by the host, 3000 otherwise |
| `AI_ENGINE_URL` | The private address of the AI engine |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Optional, for live discussion updates. Without them, open pages look for new messages every 10 seconds. The key has full access to the project: API only, never the frontend |
| `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` | Optional tracing |

Leave `DB_TARGET` unset. It is a development switch.

## 2. Database

Back up first if the database holds data. From `backend/`, with `DATABASE_URL` set:

```bash
npm ci
npm run migration:show     # [ ] is pending
npm run migration:run
```

The commands print no password. Check that the address is the one you mean. Do **not** run `npm run seed`: it creates accounts that share one password.

## 3. Restricted login

The running API should not connect as the owner of the tables.

```bash
API_DB_PASSWORD=... WORKER_DB_PASSWORD=... npm run db:logins   # 16 characters or more each
```

Set `DATABASE_RUNTIME_URL` to the same address as `DATABASE_URL` with the user `grab_api_login` and its password. The Supabase pooler expects the project in the user name, as in `grab_api_login.<project-ref>`.

## 4. First company and administrator

```bash
npm run provision -- --slug grab --name "Grab" --prefix GR \
  --admin-email admin@your.domain --admin-name "First Admin" --dry-run
```

Read the output, then run it again without `--dry-run`. The administrator has no password yet.

With a mail provider they use "Forgot password". **Without one**, set it from your own machine:

1. In `backend/.env`, point the database at production and leave `NODE_ENV` unset.
2. Start the API and the frontend in live mode.
3. On `http://localhost:5173`, choose "Forgot password" for the administrator's address.
4. Open the link in the newest file in `backend/.outbox` and choose the password.
5. Put `backend/.env` back.

## 5. Start

```bash
# API, in backend/
npm ci && npm run build
npm run start:prod
```

Keep it under a supervisor that restarts it. The health check is `GET /api/v1/health`. When it has started, the log names the database in use.

**Frontend.** Set these build variables, or the site is the demo with sample data:

```
VITE_DATA_MODE=live
VITE_API_URL=/api/v1
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable key>
```

The last two are for live discussion updates and are safe to be public.

Add the API to `vercel.json`, **above** the catch-all:

```json
"rewrites": [
  { "source": "/api/(.*)", "destination": "https://API_HOST/api/$1" },
  { "source": "/(.*)", "destination": "/index.html" }
]
```

## 6. Check after deploying

- [ ] `https://your.domain/api/v1/health` answers `{"status":"ok"}`, not the page of the app.
- [ ] Sign in works and survives a reload. A `404` or `403` on sign-in means `PORTALS` or `TRUST_PROXY` does not match what the API receives.
- [ ] An organizer uploads a PDF of nearly 10 MB, and a reviewer opens it.
- [ ] A reviewer sends an offer and the organizer accepts it.
- [ ] The bucket is private: `<project>/storage/v1/object/public/<bucket>/<key>` without signing in gives an error.
- [ ] A submitted proposal gets its AI evaluation on the reviewer's Summary page.
- [ ] A message shows on the other person's screen without a refresh, and the discussion says "Live".
- [ ] A direct reload of an inner page works.

## AI engine

From `ai-engine/`: `pip install -r requirements.txt`, set `GEMINI_API_KEY`, then `python -m uvicorn api:app --port 8000`. It has no sign-in, so only the API may reach it. It sends proposal text to Google's Gemini API; get that approved before real documents go through it.

## Later updates

Back up, run `npm run migration:run`, then deploy the new API and frontend. Migrations go forward only: `migration:revert` drops tables with their data. Repair with a new migration. Run `npm run documents:cleanup` now and then to remove half-finished uploads.

## Still open

- No approval flow for cash offers, so cash sends stay switched off.
- No file attachments in the live discussion, and no task lists.
- The AI score says how complete a proposal is. It does not set the cash limit.
