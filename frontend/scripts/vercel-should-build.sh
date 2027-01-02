#!/bin/bash
# Vercel runs this before a build ("ignoreCommand" in vercel.json). Exit 1 builds the site, exit 0 skips it.
# Only a change of the site itself is worth a build: the API has its own workflow, .github/workflows/deploy.yml
previous=$VERCEL_GIT_PREVIOUS_SHA # the last version that was deployed

# "Redeploy" on the version that is live: somebody wants it, for example after changing a setting
[ -n "$previous" ] && [ "$previous" = "$(git rev-parse HEAD)" ] && exit 1

# Vercel fetches only the newest commits. When the last version is not among them, build to be safe
if git diff --quiet "${previous:-HEAD^}" HEAD -- ':/frontend' ':/vercel.json'; then
  echo "The site did not change"
  exit 0
fi
exit 1
