#!/usr/bin/env bash
# CI: boot the freshly built emulator image, wait for the platform, run CTS.
# Runs on the self-hosted Cuttlefish runner (KVM).
set -euo pipefail

WORKDIR="${OPENGLASS_AOSP:-$HOME/aosp}"
cd "$WORKDIR"

echo "==> launch_cvd (headless)"
launch_cvd --display0=width=640,height=480,dpi=160 --daemon
trap 'stop_cvd || true' EXIT

echo "==> wait for boot"
adb wait-for-device
# The child shell must evaluate the device boot status on every iteration.
# shellcheck disable=SC2016
timeout 180 bash -c 'until [ "$(adb shell getprop sys.boot_completed | tr -d "\r")" = "1" ]; do sleep 2; done'

echo "==> Device API present?"
adb shell service check one.openglass.device.IDevice

echo "==> device-api-cts"
"$OLDPWD/cts/run.sh" --serial "$(adb get-serialno)"
