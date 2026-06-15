# openGlass

**An open-source platform for building smart glasses.**

openGlass is an on-device operating system layer (openGlassOS), a stable hardware-abstraction **Device API**, an open hardware reference design, and a phone companion protocol. It gives builders a trustworthy foundation so they can focus on their application instead of re-solving boot, power, radios, security, and updates on a device strapped to someone's face.

openGlass is a project of [Opensoft](https://opensoft.one).

## Why

Smart-glasses software today is locked to each vendor's closed stack. openGlass is the open base layer: build a product on it without rebuilding the platform, and contribute display adapters, board configs, and language support back to everyone.

Born from accessibility use cases, openGlass is designed for **assistive-grade reliability** — fail-visible, self-recovering, standalone-first. A wearable someone depends on must degrade gracefully, never silently.

## Architecture at a glance

```
            Applications  (your product — built on the Device API)
   ─────────────────────────────────────────────────────────────  ◄── Device API (stable, semver'd)
            openGlassOS    (this repo: system layer, services, HAL)
   ─────────────────────────────────────────────────────────────
            Vendor BSP     (SoC kernel, drivers — e.g. AOSP/Qualcomm)
```

Everything **below** the Device API is openGlassOS's job. Everything **above** it is interchangeable — your own app, a third-party ecosystem adapter, or nothing (standalone). See [docs/architecture/device-api.md](docs/architecture/device-api.md).

## Repository layout

| Path | Contents |
|---|---|
| `docs/` | Architecture, Device API spec, MVP plan |
| `device-api/` | Device API definitions (AIDL) + the versioned contract |
| `services/` | openGlassOS native system services (`og.*`) |
| `system/` | Stripped-AOSP build config, SELinux policy, init, partitions |
| `boards/` | Per-device board configs (emulator, dev hardware) |
| `companion/` | Phone-side companion protocol library + reference app |
| `apps/` | Reference applications (basic captioner, safe-mode captioner) |
| `cts/` | `device-api-cts` conformance test suite |
| `tools/` | Emulator harness, recorded-audio feeder, build scripts |

## Status

Pre-MVP. Active work is **Stage 1 (emulator)** per [docs/MVP-PLAN.md](docs/MVP-PLAN.md) — the platform is being built and proven on Cuttlefish before hardware bring-up. T0.2 is green: the emulator image builds, boots with SELinux enforcing, exposes the emulator capability properties, and has no Launcher/SystemUI. The Device API is not yet frozen; expect breaking changes until v1.

## Getting started

> Stage 1 targets [Cuttlefish](https://source.android.com/docs/devices/cuttlefish) (AOSP virtual device) on a Linux host. No hardware required.

```bash
./tools/setup.sh          # toolchain + Cuttlefish
./tools/build.sh emulator # build the openGlassOS image for the emulator board
./tools/run.sh            # launch in Cuttlefish
```

## Licensing

- **Software:** [Apache License 2.0](LICENSE)
- **Hardware design files** (under `boards/*/hw/`): CERN-OHL-P (see that directory's LICENSE)
- **"openGlass" name and logo:** trademark of Opensoft. The code is open; the name is protected. "openGlass compatible" branding requires passing `device-api-cts`. See [TRADEMARK.md](TRADEMARK.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The one rule that matters most: **respect the Device API boundary** — nothing above it reaches below, nothing below it depends on anything above.
