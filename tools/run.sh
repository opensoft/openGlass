#!/usr/bin/env bash
# Launch the built openGlassOS image in Cuttlefish (Stage 1).
set -euo pipefail

WORKDIR="${OPENGLASS_AOSP:-$HOME/aosp}"
cd "$WORKDIR"

if [ ! -e "$ANDROID_PRODUCT_OUT/system.img" ] 2>/dev/null && [ -z "${ANDROID_PRODUCT_OUT:-}" ]; then
  echo "No build output. Run ./tools/build.sh emulator first (and source envsetup/lunch)."; exit 1
fi

echo "==> Launching Cuttlefish (1 display, virtual mic from tools/audio-feeder)"
# A single virtual display approximating a monocular caption viewport.
launch_cvd \
  --display0=width=640,height=480,dpi=160 \
  --start_webrtc \
  "$@"

echo "==> Connect: 'adb shell'. Stop: 'stop_cvd'."
echo "    Feed audio:  ./tools/audio-feeder/feed.sh <multichannel.wav>"
echo "    Companion:   loopback on 127.0.0.1:7878 (see tools/loopback)"
