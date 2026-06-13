# Contributing to openGlass

Thanks for your interest in building the open smart-glasses platform.

## The one rule: respect the Device API boundary

openGlass's whole value is a small, stable boundary between the platform and applications.

- **Nothing above the [Device API](docs/architecture/device-api.md) may reach below it** — no app touches HALs, vendor daemons, or sysfs directly.
- **Nothing below the boundary may depend on anything above it** — openGlassOS must boot to a useful (safe-mode) state with zero applications installed.
- **The Device API is semver'd** — additions are fine in a minor version; breaking changes require a major version and a deprecation window. PRs that break the API within a major version will not be merged.
- **No Android types or platform idioms cross the boundary** — this keeps the contract implementable on non-AOSP bases and in simulation.

If a change requires reaching across the boundary, that's a signal the boundary needs a new *capability* — open an issue to discuss the API addition first.

## Development model (current)

Active work is **Stage 1 (emulator)** — see [docs/MVP-PLAN.md](docs/MVP-PLAN.md). You can contribute to almost everything without hardware, using Cuttlefish (system layer) and the Android Emulator (companion side).

## Workflow

1. Open an issue describing the change (especially anything touching `device-api/`).
2. Fork, branch, implement.
3. Run `cts/` against your build; new platform features need new conformance tests.
4. Submit a PR referencing the issue. Sign-off via DCO (`git commit -s`).

## Code areas

- `services/` — native C++/Rust system services. Each runs in its own SELinux domain; none run unconfined.
- `device-api/` — the contract. Changes here are the highest-scrutiny PRs in the project.
- `companion/`, `apps/` — application-side and reference code.
- `boards/` — add a board config to bring openGlass to new hardware.

## Licensing of contributions

By contributing you agree your code is licensed under Apache 2.0 (hardware design files under CERN-OHL-P). Do not contribute code or models under incompatible licenses — the platform must stay cleanly Apache-licensed (this includes any bundled ASR model; it must be license-clean).
