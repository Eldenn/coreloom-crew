#!/bin/sh
# Installs this Coreloom Crew from the published Coreloom Hub, with the real Coreloom Auth, the way
# people will, then uses it in a browser. SKIP_BUILD=1 uses the image that is there.
set -eu
cd "$(dirname "$0")/.."

HUB=0.2.0
version=0.0.1
work=$(mktemp -d)
export CORELOOM_HOME="$work/coreloom" HUB_HTTP_PORT=8480
hub=$CORELOOM_HOME/hub

if docker compose ls --all --quiet | grep -qx coreloom-hub; then
  echo "A Hub is already installed here: this test would replace it." >&2
  exit 1
fi

finish() {
  status=$?
  for project in coreloom-hub coreloom-crew coreloom-auth; do
    [ "$status" -eq 0 ] || docker compose --project-name "$project" logs --no-color || true
  done
  # The Hub first: Traefik is in the networks of the apps.
  for project in coreloom-hub coreloom-crew coreloom-auth; do
    docker compose --project-name "$project" down --volumes || true
  done
  docker rm --force --volumes coreloom-crew-registry || true
  rm -rf "$work"
}
trap finish EXIT

# The Hub only installs an image that a registry gives, by its fingerprint, and refuses a name with a
# port. So this one is on 443, over HTTPS: Docker accepts any certificate from this machine.
mkdir "$work/registry"
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=127.0.0.1 \
  -addext subjectAltName=IP:127.0.0.1 -keyout "$work/registry/key.pem" -out "$work/registry/cert.pem"
docker run --detach --name coreloom-crew-registry --publish 127.0.0.1:443:5000 \
  --volume "$work/registry:/tls:ro" --env REGISTRY_HTTP_TLS_CERTIFICATE=/tls/cert.pem \
  --env REGISTRY_HTTP_TLS_KEY=/tls/key.pem registry:3.0.0
[ -n "${SKIP_BUILD:-}" ] ||
  docker build --quiet --build-arg "CREW_VERSION=$version" --tag coreloom-crew:test .
image=127.0.0.1/coreloom-crew
docker tag coreloom-crew:test "$image:$version"
curl -fsS --cacert "$work/registry/cert.pem" --retry 20 --retry-all-errors --retry-delay 1 \
  -o /dev/null https://127.0.0.1/v2/
docker push --quiet "$image:$version"
postgres=postgres:17.12-alpine3.25
docker pull --quiet "$postgres"
fingerprint() {
  docker image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$1" |
    sed -n "s|^$2@||p" | head -n 1
}
sh scripts/render-release.sh "$version" "$image:$version@$(fingerprint "$image:$version" "$image")" \
  "$postgres@$(fingerprint "$postgres" postgres)" "$work/catalog/$version"

curl -fsSL "https://github.com/Eldenn/coreloom-hub/releases/download/v$HUB/install.sh" | sh
# The same Hub, with this Crew in its catalog.
published=$(sed -n 's/^ *image: *\(.*coreloom-hub[:@].*\)$/\1/p' "$hub/compose.yaml")
printf 'FROM %s\nCOPY . /app/catalog/coreloom-crew\n' "$published" |
  docker build --quiet --file - --tag coreloom-hub-with-crew:test "$work/catalog"
sed "s|$published|coreloom-hub-with-crew:test|" "$hub/compose.yaml" >"$work/compose.yaml"
mv "$work/compose.yaml" "$hub/compose.yaml"
docker compose --project-directory "$hub" up --detach --wait

HUB_URL="http://hub.coreloom.localhost:$HUB_HTTP_PORT" \
  pnpm --filter @coreloom-crew/web exec playwright test --config playwright.installed.config.ts
