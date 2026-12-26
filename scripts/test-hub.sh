#!/bin/sh
# Starts Coreloom Crew from the files of a release, the way Coreloom Hub does, twice: the second time
# on the data of the first. SKIP_BUILD=1 uses the image that is there. Nobody can sign in: the browser
# tests do it, without Docker.
set -eu
cd "$(dirname "$0")/.."

work=$(mktemp -d)
export COMPOSE_PROJECT_NAME=coreloom-crew-test
export APP_KEY=only-for-tests-only-for-tests-only DB_PASSWORD=only-for-tests
export COMPOSE_FILE="$work/compose.yaml:scripts/test-hub.compose.yaml"
export APP_URL=http://127.0.0.1:8492
export OIDC_ISSUER=http://auth.invalid/oidc OIDC_CLIENT_ID=crew OIDC_CLIENT_SECRET=only-for-tests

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
curl -fsS "$APP_URL/api/health" | grep '"version":"0.0.0-test"'
curl -fsS "$APP_URL/api/session" | grep '{"user":null}'
curl -fsS "$APP_URL/projects" | grep '<title>Coreloom Crew</title>'
sql() { docker compose exec -T postgres psql -U crew -d crew -tAc "$1"; }
sql "insert into users (logto_id, created_at, updated_at) values ('ada', now(), now())"
echo "== Again, on the same data"
docker compose up --detach --wait --wait-timeout 180 --force-recreate
curl -fsS "$APP_URL/api/health" | grep '"status":"ok"'
[ "$(sql 'select logto_id from users')" = ada ]
