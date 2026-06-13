# Building & booting openGlassOS in the emulator (Stage 1)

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
./tools/setup.sh                 # long: installs deps, repo init, repo sync

# 2. Build the stripped openGlass image for Cuttlefish.
./tools/build.sh emulator        # lunch openglass_cf_x86_64-userdebug; m

# 3. Boot it.
./tools/run.sh                   # launch_cvd with a 640x480 mono viewport
```

## Definition of done (T0.2)

1. `repo sync` + `build.sh emulator` complete without error (the strip list errors loudly on any unknown package — that's the safety net).
2. `run.sh` boots Cuttlefish to a running system with **no launcher / no SystemUI** — it comes up into the openGlass appliance state.
3. `adb shell getprop sys.boot_completed` → `1`.
4. `adb shell getprop ro.openglass.board` → `emulator` (capability manifest is live).
5. `adb shell service check one.openglass.device.IDevice` succeeds once og.deviced is implemented (M2) — at T0.2 the stub primary app simply launches.

## What this validates vs. defers

- **Validates:** the strip list is correct against the pinned AOSP tag; the product/board config is sound; the boot-to-app path works; the capability manifest plumbs through.
- **Defers to hardware (Stage 2):** real audio latency, mic-array beamforming, DSI display optics, power/suspend, NPU performance. The emulator board declares these honestly (mono, 1 mic, no DSP) so code paths match a real monocular board.

## Re-base caution

The `PRODUCT_PACKAGES_REMOVE` list in `system/striplist/strip.mk` is tied to the pinned AOSP version. When bumping AOSP, re-verify the list — renamed/removed modules will fail the build by design. Treat an AOSP bump as its own reviewed change.
