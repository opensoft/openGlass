# og.audiod

Microphone capture, beamforming frontend, and audio routing policy. Implements
the `IAudio` Device API interface. (Implemented in M1; this directory currently
documents the design and the T0.5 capture-backend seam.)

## Capture backends

`og.audiod` reads from a **capture backend** selected by board config
(`ro.openglass.audio.capture`). This indirection is what lets the same pipeline
run on the emulator, on dev hardware, and against recorded audio:

| Backend | `ro.openglass.audio.capture` | Source | Stage |
|---|---|---|---|
| HAL mic | `hal` | the platform audio HAL (real mic / array) | hardware (M5) |
| Recorded | `recorded` | the T0.5 feeder over TCP (default port 7800) | emulator (Stage 1) |
| Cuttlefish mic | `cf` | Cuttlefish's built-in virtual mic (mono/stereo) | emulator fallback |

The **recorded** backend is the T0.5 target: it accepts the capture stream
defined in `tools/audio-feeder/src/captureStream.ts` (`"OGAC"` header +
timestamped multichannel frames) and presents those frames to the pipeline
exactly as the HAL mic backend would — so beamforming/diarization frontends see
true N-channel array audio in the emulator.

## Routing policy & local-only mode

`og.audiod` owns audio routing (not AOSP audio-policy XML) so it can assert, in
local-only mode, that captured audio reaches only local consumers. The
enforcement is the SELinux `_local` domain + netfilter backstop (see
system-layer.md §8); `og.audiod` honors the mode and never opens a network sink
for capture while it is active.

## Status (T1.3 — implemented, pending first emulator build)

Rust service (`og.audiod`), registers `one.openglass.device.IAudio/default`,
runs in its own SELinux domain (`system/sepolicy/private/og_audiod.te`). Build &
verify steps and the expected denial-shakeout are in `T1.3-HANDOFF.md`.

- [x] `IAudio` — `subscribe`/`unsubscribe` with a session registry and per-session
      conversion; `speak`/`setLeAudioRouting` stubbed (deferred milestone).
- [x] Capture-backend selection (`ro.openglass.audio.capture`) + `recorded`
      backend: TCP **server** on loopback 7800, consumes the OGAC `captureStream`.
- [x] Beamform-to-mono (placeholder) + linear resample frontend; unit-tested
      (`atest og.audiod.test`).
- [ ] Low-latency MMAP path; measure against the 20 ms budget (hardware, M4).
- [ ] `hal` and `cf` backends (currently log-and-idle stubs).
- [ ] Real beamforming/diarization frontend (replaces the channel-average seam).
