#!/usr/bin/env bash
# Launch the built openGlassOS image in Cuttlefish (Stage 1).
set -euo pipefail

WORKDIR="${OPENGLASS_AOSP:-$HOME/aosp}"
LUNCH_TARGET="openglass_cf_x86_64-trunk_staging-userdebug"
cd "$WORKDIR"

set +u
# shellcheck disable=SC1091
source build/envsetup.sh
lunch "$LUNCH_TARGET" >/dev/null
set -u

if [ ! -e "${ANDROID_PRODUCT_OUT}/system.img" ]; then
  echo "No build output. Run ./tools/build.sh emulator first."; exit 1
fi

if [ ! -x /usr/lib/cuttlefish-common/bin/capability_query.py ]; then
  echo "Missing Cuttlefish capability probe. Run ./tools/setup.sh first."; exit 1
fi

# Cuttlefish/crosvm uses many descriptors for disks, serial pipes, and host
# services. WSL commonly starts shells at 1024, which is too low.
ulimit -n "${OPENGLASS_CVD_NOFILE:-1048576}" 2>/dev/null || ulimit -n 65536 2>/dev/null || true

echo "==> Launching Cuttlefish (1 display, virtual mic from tools/audio-feeder)"
# A single virtual display approximating a monocular caption viewport.
launch_cvd \
  --display0=width=640,height=480,dpi=160 \
  --start_webrtc \
  --report_anonymous_usage_stats=n \
  --vhost_user_vsock=true \
  "$@"

echo "==> Connect: 'adb shell'. Stop: 'stop_cvd'."
echo "    Feed audio:  ./tools/audio-feeder/feed.sh <multichannel.wav>"
echo "    Companion:   loopback on 127.0.0.1:7878 (see tools/loopback)"
