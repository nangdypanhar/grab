#!/bin/bash
# Brings this server to the newest main. GitHub Actions runs it after the tests pass.
set -euo pipefail

# In a function, so bash has read all of it before git replaces this file
main() {
  cd "$(dirname "$(readlink -f "$0")")"
  git fetch origin main
  git checkout -q main
  git merge --ff-only origin/main
  docker compose build

  # Migrations change real data, so a person runs them
  local migrations
  migrations=$(docker compose run --rm -T tools)
  if grep -qF '[ ]' <<<"$migrations"; then
    echo "STOPPED: the running version was left as it is. These migrations are pending:"
    grep -F '[ ]' <<<"$migrations"
    echo "Run them (deploy/README.md, step 3), then run this deployment again."
    exit 1
  fi

  docker compose up -d --wait --wait-timeout 300 --remove-orphans
  docker image prune -f >/dev/null
  docker builder prune -f --filter until=336h >/dev/null
  echo "Deployed $(git log -1 --format='%h %s')"
}
main
