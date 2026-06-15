# Building & booting openGlassOS in the emulator (Stage 1)

T0.2 status: complete as of 2026-06-14 on WSL Ubuntu 24.04. The checked-in setup/build/run scripts include the fixes needed for AOSP 15 lunch targets, Cuttlefish host capability probing, WSL file-descriptor limits, and no Launcher/SystemUI boot verification.

This is the T0.2 procedure. It needs a Linux build box — **not** doable in a constrained environment. Once these steps pass, ~60% of the MVP can be developed with no hardware.

## Prerequisites

- Ubuntu 22.04 or 24.04, x86_64
- **~400 GB free disk**, 16 GB+ RAM (32 GB recommended), KVM enabled (`kvm-ok`)
- Fast connection (AOSP sync is tens of GB)

## Steps

```bash
git clone https://github.com/opensoft/openGlass
cd openGlass

# 1. Toolchain + AOSP source (Cuttlefish target) + openGlass overlay.
#    Pins AOSP tag (AOSP_BRANCH) and grafts this repo in via manifest/openglass.xml.
#    After repo sync, setup refreshes device/opensoft/openglass from this local checkout
#    so local T0.2 fixes are present in the AOSP tree before the first build.
./tools/setup.sh                 # long: installs deps, Cuttlefish probe, repo init, repo sync

# If setup adds you to kvm/cvdnetwork/render for the first time, restart WSL
# before launching Cuttlefish so group membership refreshes:
# powershell.exe -NoProfile -Command 'wsl --shutdown'

# 2. Build the stripped openGlass image for Cuttlefish.
./tools/build.sh emulator        # lunch openglass_cf_x86_64-trunk_staging-userdebug; m

# 3. Boot it.
./tools/run.sh                   # launch_cvd with a 640x480 mono viewport
```

## Definition of done (T0.2)

1. `repo sync` + `build.sh emulator` complete without error (the strip list errors loudly on any unknown package — that's the safety net).
2. `run.sh` boots Cuttlefish to a running system with **no launcher / no SystemUI** — it comes up into the openGlass appliance state.
3. `adb shell getprop sys.boot_completed` → `1`.
4. `adb shell getprop ro.openglass.board` → `emulator` (capability manifest is live).
5. `adb shell getprop ro.openglass.sepolicy` → `enforcing`, and `adb shell getenforce` → `Enforcing`.
6. `adb shell service check one.openglass.device.IDevice` is **not** expected to pass until M2.

Useful verification commands:

```bash
cd "$HOME/aosp"
out/host/linux-x86/bin/adb wait-for-device
out/host/linux-x86/bin/adb shell getprop sys.boot_completed
out/host/linux-x86/bin/adb shell getprop ro.openglass.board
out/host/linux-x86/bin/adb shell getprop ro.openglass.sepolicy
out/host/linux-x86/bin/adb shell getenforce
out/host/linux-x86/bin/adb shell cmd package list packages \
  | grep -E '^package:com\.android\.(systemui|launcher3)$' || true
out/host/linux-x86/bin/adb shell ps -A \
  | grep -E 'com\.android\.(systemui|launcher3)( |$)' || true
```

## What this validates vs. defers

- **Validates:** the strip layer is correct against the pinned AOSP tag; the product/board config is sound; the appliance image boots without Launcher/SystemUI; the capability manifest plumbs through as system properties.
- **Defers to hardware (Stage 2):** real audio latency, mic-array beamforming, DSI display optics, power/suspend, NPU performance. The emulator board declares these honestly (mono, 1 mic, no DSP) so code paths match a real monocular board.

## Implementation notes

- AOSP 15 uses `<product>-<release>-<variant>` lunch combos. The emulator target is `openglass_cf_x86_64-trunk_staging-userdebug`.
- `PRODUCT_PROPERTY_OVERRIDES` lands `ro.openglass.*` in the wrong runtime namespace for this target. The board and strip layer use `PRODUCT_SYSTEM_PROPERTIES` so `adb shell getprop ro.openglass.*` reads back correctly.
- AOSP 15 does not consume the old `PRODUCT_PACKAGES_REMOVE` pattern here. `system/striplist/OpenGlassNoUi` is a tiny no-code platform APK whose `LOCAL_OVERRIDES_PACKAGES` removes inherited `Launcher3`, `Launcher3QuickStep`, and `SystemUI` from the image.
- The `OpenGlassNoUi` APK is intentionally allowed through `PRODUCT_ARTIFACT_PATH_REQUIREMENT_ALLOWED_LIST` as the narrow product-specific marker needed to express those overrides.
- WSL's Microsoft kernel may lack `/dev/vhost-vsock`; `tools/run.sh` passes `--vhost_user_vsock=true` and raises `ulimit -n` before `launch_cvd`.

## Day-to-day builds (incremental & per-module)

The multi-hour run above is the **first clean build** only. After that, AOSP builds
**incrementally** — Soong/Ninja recompiles just what changed and relinks the image
(typically minutes; the first T0.2 incremental rebuild was ~5 min). As long as
`~/aosp/out` is intact, you never repeat the full build for a code change.

```bash
cd "$HOME/aosp" && source build/envsetup.sh
lunch openglass_cf_x86_64-trunk_staging-userdebug

# Rebuild the whole image incrementally (after editing any service/app):
cd "$HOME/projects/openGlass" && ./tools/build.sh emulator

# Or build a single module while iterating (faster):
cd "$HOME/aosp"
m og.audiod                 # just the one service binary
m og.compositord            # etc.

# Run a module's host-side unit tests (no emulator needed):
atest og.audiod.test        # ogac wire-format + frontend conversion tests
```

After an incremental build you can re-launch without rebooting everything:

```bash
adb root && adb remount        # userdebug image
adb sync system                # push changed /system files
adb reboot                     # or restart just the service: adb shell stop/start
```

A **full clean rebuild** is only forced by global changes: wiping `out/`
(`m clobber`), changing the lunch target, bumping the AOSP tag, or re-syncing the
tree. A new service (e.g. `og.audiod`) plus its sepolicy is an incremental add —
the AIDL Rust backend and the new module compile once, then cache.

> SELinux note: sepolicy edits recompile the policy and repack the image but stay
> incremental. Never switch to permissive to clear a denial — add the specific
> allow (constitution Art. IV).

## Disk usage & reclaiming space

A built tree (`~/aosp`) is ~300–450 GB: `.repo/` (git mirrors, 100–200 GB), the
source working tree (~100–150 GB), and `out/` (~100–150 GB). Measure with:

```bash
du -sh ~/aosp ~/aosp/.repo ~/aosp/out 2>/dev/null
```

- **Keep `out/`** while actively building — deleting it forces the next build to be
  a full clean one. It's the biggest safe reclaim, but only when pausing AOSP work.
- **Don't hand-delete `.repo/`** — `repo sync` needs it; it's a one-way door.
- **WSL gotcha:** the `ext4.vhdx` grows but never shrinks on its own, so deleting
  files inside WSL does **not** return space to Windows until you compact it:
  `wsl --shutdown` then `wsl --manage Ubuntu-24.04 --set-sparse true` (or
  `diskpart` → `select vdisk` → `compact vdisk`).

## Re-base caution

The no-UI override list in `system/striplist/Android.mk` is tied to the pinned AOSP version. When bumping AOSP, re-verify the inherited Launcher/SystemUI module names and the final installed file lists. Treat an AOSP bump as its own reviewed change.
