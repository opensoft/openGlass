#!/usr/bin/env bash
# Build an openGlassOS image for a board.
#   ./tools/build.sh emulator     # Cuttlefish (Stage 1)
#   ./tools/build.sh ar1-grd      # AR1 dev hardware (Stage 2)
set -euo pipefail

BOARD="${1:-emulator}"
WORKDIR="${OPENGLASS_AOSP:-$HOME/aosp}"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

case "$BOARD" in
  emulator) LUNCH_TARGET="openglass_cf_x86_64-trunk_staging-userdebug" ;;
  ar1-grd)  LUNCH_TARGET="openglass_ar1-trunk_staging-userdebug" ;;
  *) echo "unknown board: $BOARD (see boards/)"; exit 1 ;;
esac

if [ ! -d "$WORKDIR/.repo" ]; then
  echo "AOSP tree not found at $WORKDIR — run ./tools/setup.sh first."; exit 1
fi

echo "==> Building board=$BOARD target=$LUNCH_TARGET"
cd "$WORKDIR"
# shellcheck disable=SC1091
set +u
source build/envsetup.sh
lunch "$LUNCH_TARGET"
m -j"$(nproc)"
set -u
echo "==> Build complete. Run: ./tools/run.sh"
