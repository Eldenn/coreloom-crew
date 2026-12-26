#!/bin/sh
# Starts Coreloom Crew from the files of a release, the way Coreloom Hub does, and opens it in a
# browser, twice: the second time on the data of the first. SKIP_BUILD=1 uses the image that is there.
set -eu
cd "$(dirname "$0")/.."

work=$(mktemp -d)
export COMPOSE_PROJECT_NAME=coreloom-crew-test
export APP_KEY=only-for-tests-only-for-tests-only DB_PASSWORD=only-for-tests
export COMPOSE_FILE="$work/compose.yaml:scripts/test-hub.compose.yaml"
export CREW_URL=http://127.0.0.1:8492

finish() {
  status=$?
  [ "$status" -eq 0 ] || docker compose logs --no-color || true
  docker compose down --volumes || true
  rm -rf "$work"
}
trap finish EXIT

if [ -z "${SKIP_BUILD:-}" ]; then
  docker build --quiet --build-arg CREW_VERSION=0.0.0-test --tag coreloom-crew:test .
fi
sh scripts/render-release.sh 0.0.0-test coreloom-crew:test postgres:17.12-alpine3.25 "$work"

docker compose up --detach --wait --wait-timeout 180
curl -fsS "$CREW_URL/api/health" | grep '"version":"0.0.0-test"'
pnpm --filter @coreloom-crew/web test:e2e
echo "== Again, on the same data"
docker compose up --detach --wait --wait-timeout 180 --force-recreate
curl -fsS "$CREW_URL/api/health" | grep '"status":"ok"'
