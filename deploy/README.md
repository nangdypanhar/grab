# One server on AWS

The API and the AI engine run on one EC2 instance with Docker. Caddy makes the HTTPS certificate. The site stays on Vercel, the database and the PDFs in Supabase.

Read "Fix or accept before it is public" in [docs/deployment-handoff.md](../docs/deployment-handoff.md) first.

## 1. Launch the instance

| Setting | Value |
| --- | --- |
| Type | `m7i-flex.large` (2 vCPU, 8 GB). The AI engine needs about 3 GB |
| Image | Ubuntu Server 24.04 LTS, 64-bit x86 |
| Disk | 40 GB `gp3` |
| Security group | 80 and 443 from anywhere, 22 from your own address only |
| Elastic IP | One, attached to the instance |

Set a budget alert in AWS Billing. Then point the DNS A record of the API's address at the Elastic IP: the certificate cannot be made before that works. Without a domain, use `<elastic-ip>.sslip.io` as `API_DOMAIN`: it already points at that IP.

## 2. Install Docker and get the code

```bash
ssh -i your-key.pem ubuntu@ELASTIC_IP
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu && exit      # sign in again after this
git clone YOUR_REPOSITORY grab && cd grab/deploy
./setup.sh        # asks for the settings. Or by hand: cp .env.example .env && chmod 600 .env
```

## 3. Database and first administrator

```bash
docker compose build
docker compose run --rm tools               # [ ] is pending
docker compose run --rm tools npx typeorm migration:run -d dist/database/data-source.js
docker compose run --rm tools node dist/cli/db-login.js
```

For a new company, use `docker compose run --rm tools node dist/cli/provision.js` with the options in [backend/README.md](../backend/README.md#commands).

## 4. Start

```bash
docker compose up -d
docker compose ps                           # every line says healthy or running
curl https://API_DOMAIN/api/v1/health      # {"status":"ok"}
```

Everything else answers `404` until Vercel is connected.

## 5. Connect the site on Vercel

Set these in the Vercel project: `ORIGIN_SECRET` (the same value as on the server), `VITE_DATA_MODE=live`, `VITE_API_URL=/api/v1`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the publishable key).

Replace `rewrites` in `vercel.json` with this and redeploy:

```json
"routes": [
  {
    "src": "/api/(.*)",
    "dest": "https://API_DOMAIN/api/$1",
    "transforms": [
      { "type": "request.headers", "op": "set", "target": { "key": "x-origin-secret" }, "args": "$ORIGIN_SECRET", "env": ["ORIGIN_SECRET"] }
    ]
  },
  { "handle": "filesystem" },
  { "src": "/(.*)", "dest": "/index.html" }
]
```

Then go through the checks in step 6 of the handoff. Test a PDF of nearly 10 MB: Vercel does not document an upload limit for requests it passes on. Only the address in `PORTAL_HOST` can sign in, not Vercel's preview addresses.

## 6. Deploy by itself on every push to main

Each push deploys only what it changed:

| Changed | Vercel (site) | GitHub Actions (server) |
| --- | --- | --- |
| `frontend/`, `vercel.json` | Builds | Nothing |
| `backend/`, `ai-engine/`, `deploy/` | Skips, "Canceled by Ignored Build Step" | Tests, then deploys. Only containers that changed restart |
| Both | Builds | Tests, then deploys |

Vercel asks `frontend/scripts/vercel-should-build.sh`. After changing a setting in Vercel, use Redeploy on the version that is live.

`.github/workflows/deploy.yml` tests the backend, then runs `deploy/deploy.sh` on the server. It stops without touching the running version when a migration is pending.

On the server, make a key that can do nothing except run that script:

```bash
ssh-keygen -t ed25519 -N '' -f ~/deploy-key
echo "restrict,command=\"$HOME/grab/deploy/deploy.sh\" $(cat ~/deploy-key.pub)" >> ~/.ssh/authorized_keys
cat ~/deploy-key                                          # SERVER_SSH_KEY
echo "ELASTIC_IP $(cat /etc/ssh/ssh_host_ed25519_key.pub)"  # SERVER_KNOWN_HOSTS
```

In GitHub, Settings, Secrets and variables, Actions:

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `SERVER_HOST` | The Elastic IP |
| Secret | `SERVER_SSH_KEY` | The private key printed above. Then delete `~/deploy-key*` |
| Secret | `SERVER_KNOWN_HOSTS` | The last line printed above |
| Variable | `DEPLOY_ENABLED` | `true` |

GitHub connects from many addresses, so port 22 has to be open to everyone in the security group. Ubuntu on EC2 accepts keys only, never passwords. The server also has to be running: a deployment to a stopped instance fails, and can be run again from the Actions tab.

If the repository is private, the server needs its own read-only key to pull: make one with `ssh-keygen`, add the `.pub` file under Settings, Deploy keys, and clone with the `git@github.com:` address.

## Every day

| Task | Command |
| --- | --- |
| Logs | `docker compose logs -f api` (or `ai-engine`, `proxy`) |
| Update | `./deploy.sh`, or push to `main` after step 6 |
| After changing `.env` | `docker compose up -d` |
| Back up what the AI learned | `docker compose cp ai-engine:/app/data ./ai-data-backup` |
| Save money | Stop the instance in the AWS console. Everything starts by itself when it is started again. The disk and the address still cost money |

An evaluation that was running when the server stopped is marked as failed. A reviewer can press Retry.
