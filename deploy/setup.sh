#!/bin/bash
# Asks for the settings and writes deploy/.env. The other secrets are made here. Nothing is printed or sent.
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
[ -e .env ] && { echo "deploy/.env already exists. Edit it with: nano $PWD/.env"; exit 1; }

ask() { local v; read -rp "$2: " v; printf -v "$1" '%s' "$(tr -d '[:space:]' <<<"$v")"; }
secret() { local v; read -rsp "$2 (hidden while you paste): " v; echo; printf -v "$1" '%s' "$(tr -d '[:space:]' <<<"$v")"; }
fail() { echo "Not saved: $1"; exit 1; }

ask API_DOMAIN "Address of this server, like 1-2-3-4.sslip.io"
ask PORTAL_HOST "Address of the site, like your-site.vercel.app"
secret DATABASE_URL "Supabase session pooler address, with your password in it"
secret SUPABASE_SERVICE_KEY "Supabase secret key"
secret GEMINI_API_KEY "Gemini key"

for name in API_DOMAIN PORTAL_HOST; do
  v=${!name}; v=${v#https://}; printf -v "$name" '%s' "${v%%/*}"
done
pattern='^postgres(ql)?://postgres\.([a-z0-9]+):([^@]+)@([a-z0-9.-]+\.pooler\.supabase\.com):5432/([^?]+)'
[[ $DATABASE_URL =~ $pattern ]] || fail "the database address should look like postgresql://postgres.PROJECT:PASSWORD@....pooler.supabase.com:5432/postgres. Write @ in the password as %40"
project=${BASH_REMATCH[2]} password=${BASH_REMATCH[3]} host=${BASH_REMATCH[4]} database=${BASH_REMATCH[5]}
[[ $password == *YOUR-PASSWORD* ]] && fail "replace [YOUR-PASSWORD] in the database address with the real one"
[[ $API_DOMAIN == *.* && $PORTAL_HOST == *.* ]] || fail "both addresses are needed"
[[ $SUPABASE_SERVICE_KEY && $GEMINI_API_KEY ]] || fail "both keys are needed"
[[ $DATABASE_URL$SUPABASE_SERVICE_KEY$GEMINI_API_KEY == *\'* ]] && fail "write ' in the password as %27"

api_password=$(openssl rand -hex 24)
umask 077
cat > .env <<EOF
API_DOMAIN=$API_DOMAIN
PORTAL_HOST=$PORTAL_HOST
ORIGIN_SECRET=$(openssl rand -hex 32)
COMPANY_SLUG=grab
DATABASE_URL='$DATABASE_URL'
DATABASE_RUNTIME_URL='postgresql://grab_api_login.$project:$api_password@$host:5432/$database'
API_DB_PASSWORD=$api_password
WORKER_DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
# On the disk of this server: lost when the server is deleted. s3 needs the S3_* settings of .env.example
STORAGE_DRIVER=local
SUPABASE_URL=https://$project.supabase.co
SUPABASE_SERVICE_KEY='$SUPABASE_SERVICE_KEY'
GEMINI_API_KEY='$GEMINI_API_KEY'
GEMINI_MODEL=gemini-3.5-flash-lite
EOF
echo "Saved $PWD/.env"
