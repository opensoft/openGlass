#!/usr/bin/env bash
# openGlass toolchain + Cuttlefish setup (Stage 1, no hardware).
# Idempotent: safe to re-run. Targets Ubuntu 22.04/24.04 x86_64.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
AOSP_BRANCH="${AOSP_BRANCH:-android-15.0.0_r1}"   # pin; see boards/emulator
WORKDIR="${OPENGLASS_AOSP:-$HOME/aosp}"

echo "==> openGlass setup"
echo "    repo root : $REPO_ROOT"
echo "    AOSP dir  : $WORKDIR"
echo "    AOSP tag  : $AOSP_BRANCH"

# --- host packages (AOSP build + Cuttlefish) -----------------------------
echo "==> Installing host packages (sudo)"
sudo apt-get update
sudo apt-get install -y \
  git curl python3 python3-pip openjdk-21-jdk \
  build-essential zip unzip rsync ccache libssl-dev \
  qemu-kvm bridge-utils # Cuttlefish needs KVM

# --- repo tool -----------------------------------------------------------
if ! command -v repo >/dev/null 2>&1; then
  echo "==> Installing 'repo'"
  mkdir -p "$HOME/.bin"
  curl -s https://storage.googleapis.com/git-repo-downloads/repo > "$HOME/.bin/repo"
  chmod a+x "$HOME/.bin/repo"
  export PATH="$HOME/.bin:$PATH"
  echo 'export PATH="$HOME/.bin:$PATH"' >> "$HOME/.bashrc"
fi

# --- AOSP source (Cuttlefish target) -------------------------------------
mkdir -p "$WORKDIR"
cd "$WORKDIR"
if [ ! -d .repo ]; then
  echo "==> repo init ($AOSP_BRANCH)"
  repo init -u https://android.googlesource.com/platform/manifest -b "$AOSP_BRANCH" --depth=1
  # Overlay openGlass directories into the AOSP tree (see manifest/local).
  mkdir -p .repo/local_manifests
  cp "$REPO_ROOT/manifest/openglass.xml" .repo/local_manifests/ 2>/dev/null || true
fi
echo "==> repo sync (this downloads ~tens of GB; be patient)"
repo sync -c -j"$(nproc)"

echo "==> Done. Next: ./tools/build.sh emulator"
