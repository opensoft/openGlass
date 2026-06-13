# tools

Build, run, and test tooling — Stage 1 is designed to need nothing but a Linux host.

- `setup.sh` — install toolchain + Cuttlefish (placeholder; populated in M0/T0.1).
- `build.sh <board>` — build the openGlassOS image for a board (`emulator`, `ar1-grd`, …).
- `run.sh` — launch the built image in Cuttlefish.
- `audio-feeder/` — recorded **multichannel** WAV → virtual audio capture source, the mic-array stand-in for Stage 1 (MVP T0.5).
- `loopback/` — TCP-loopback transport for the companion protocol, so the off-device path is testable with no radios (MVP T0.4).

See docs/MVP-PLAN.md §4 (emulation toolchain).
