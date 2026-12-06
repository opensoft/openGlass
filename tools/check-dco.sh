#!/usr/bin/env bash
# Verify each commit in the PR range carries a DCO Signed-off-by line.
set -euo pipefail

range="${1:-origin/main..HEAD}"
commits="$(git rev-list "$range")"
missing=0
while read -r sha; do
  [ -z "$sha" ] && continue
  if ! git log -1 --format='%b' "$sha" | grep -q '^Signed-off-by: '; then
    echo "Missing Signed-off-by: $(git log -1 --oneline "$sha")"; missing=1
  fi
done <<< "$commits"

[ "$missing" -eq 0 ] && echo "DCO: OK"
exit "$missing"
