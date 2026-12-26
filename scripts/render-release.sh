#!/bin/sh
# Writes the two files Coreloom Hub needs to install one version. Images come with their fingerprint.
# Usage: render-release.sh <version> <crew> <postgres> <folder>
set -eu
version=$1 crew=$2 postgres=$3 out=$4

cd "$(dirname "$0")/.."
mkdir -p "$out"
sed "s|__VERSION__|$version|" hub/coreloom.yaml >"$out/coreloom.yaml"
sed "s|__CREW_IMAGE__|$crew|; s|__POSTGRES_IMAGE__|$postgres|" hub/compose.yaml >"$out/compose.yaml"
if grep -n '__[A-Z_]*__' "$out/coreloom.yaml" "$out/compose.yaml"; then
  echo "A placeholder is left in the release." >&2
  exit 1
fi
