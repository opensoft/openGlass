#!/usr/bin/env bash
# Install the host-side Cuttlefish capability probe expected by launch_cvd.
set -euo pipefail

CF_SRC="${CF_SRC:-$HOME/src/android-cuttlefish}"
SRC="$CF_SRC/base/host/deploy/capability_query.py"
DEST_DIR="/usr/lib/cuttlefish-common/bin"
DEST="$DEST_DIR/capability_query.py"

echo "==> Installing Cuttlefish capability probe"

if [ ! -f "$SRC" ]; then
  mkdir -p "$(dirname "$CF_SRC")"
  if [ -d "$CF_SRC/.git" ]; then
    git -C "$CF_SRC" pull --ff-only
  elif [ -e "$CF_SRC" ]; then
    echo "Found $CF_SRC, but it is not a git checkout and $SRC is missing."
    echo "Move it aside or set CF_SRC to a google/android-cuttlefish checkout."
    exit 1
  else
    git clone --depth=1 https://github.com/google/android-cuttlefish "$CF_SRC"
  fi
fi

if [ ! -f "$SRC" ]; then
  echo "Missing $SRC after fetching google/android-cuttlefish."
  exit 1
fi

sudo install -d -m 0755 "$DEST_DIR"
sudo install -m 0755 "$SRC" "$DEST"

if ! getent group cvdnetwork >/dev/null 2>&1; then
  sudo addgroup --system cvdnetwork
fi

groups_to_add=()
for group in kvm cvdnetwork render; do
  if getent group "$group" >/dev/null 2>&1 && ! id -nG "$USER" | tr ' ' '\n' | grep -qx "$group"; then
    groups_to_add+=("$group")
  fi
done

if [ "${#groups_to_add[@]}" -gt 0 ]; then
  joined_groups="$(IFS=,; echo "${groups_to_add[*]}")"
  sudo usermod -aG "$joined_groups" "$USER"
  echo "Added $USER to: $joined_groups"
  echo "Restart WSL before launching Cuttlefish so group membership refreshes:"
  echo "  powershell.exe -NoProfile -Command 'wsl --shutdown'"
fi

"$DEST" qemu_cli >/dev/null
echo "Installed $DEST"
