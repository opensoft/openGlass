# openGlass MVP — Plan & Task Breakdown

*v0.1 — 2026-06-12. Companion to the [architecture docs](architecture/system-layer.md). This plan scopes the **minimum openGlass platform that downstream products can be built on top of**. The MVP is the platform foundation; applications are built above the Device API.*

## 1. Guiding decision: what "MVP" means here

openGlass MVP is **not** a polished consumer product. It is the smallest platform that:

1. Boots an AR1-class dev device to a working state,
2. Exposes a v1 [Device API](architecture/device-api.md) stable enough that application developers can start building against it and not have it move underneath them,
3. Renders captions on a display and streams mic audio to an app — the one end-to-end path every product shares,
4. Survives crashes (safe mode) and updates itself (OTA).

Everything else — translation, multi-speaker AI, cloud services, domain-specific features — is application-layer or post-MVP. **The MVP's job is to make the Device API real and trustworthy.** If an application developer can target it without touching the system layer, the MVP succeeded.

## 2. Scope

### In scope (MVP)
- Bring-up on the dev hardware (Thundercomm AR1 GRD + retrofitted display, or G1/Mentra as interim adapters)
- Device API v1: `audio`, `display` (compositor contract), `events`, `power` (observe), `connectivity` (BT + Wi-Fi), `apps` (load a signed on-device app)
- Companion protocol over BLE (the off-device face) + an open reference companion app skeleton
- Stripped AOSP boot to a single primary app; boot-to-app target met
- Reference captioning app (basic on-device ASR) — proves the audio→display path, nothing more
- Safe-mode fallback captioner + watchdog
- A/B OTA with owner-held signing keys
- SELinux enforcing; local-only mode mechanism (the auditable privacy primitive)
- `device-api-cts` conformance test skeleton

### Out of scope (MVP — deferred to the application layer or later)
- Cellular/RedCap integration (USB-tether prototype only; not in MVP image)
- Camera pipeline (Device API reserves `camera`; not implemented in MVP)
- Always-on DSP integration (reserve `events` DSP path; wake-word/sound models come later)
- Any speech/language AI beyond the basic reference captioner; cloud connectivity tier (all application-layer)
- Binocular alignment/disparity (MVP can be monocular; compositor contract carries `depth` but ignores it)
- MentraOS adapter agent (post-MVP; architecture allows it, MVP doesn't ship it)
- Fleet/MDM, telemetry backend

## 3. Hardware track (runs parallel — gates the software)

| # | Task | Notes / blocker |
|---|---|---|
| H1 | Confirm Thundercomm GRD exposes MIPI DSI + BSP panel support | **Hard gate** — blocks display bring-up; ask before PO |
| H2 | Order ~6 Thundercomm AR1 GRD dev units | order spares |
| H3 | Order JBD light-engine eval + waveguide samples (Dispelix/Vuzix) | 6–10 wk lead — order same week as H2 |
| H4 | Maker retrofits display onto GRD | frankenstein OK; validates DSI path only |
| H5 | Interim: G1 + Mentra Live as Device API display/audio adapters | unblocks software before H4 lands |
| H6 | Obtain full BSP source + signing-key freedom from Thundercomm | contractual; blocks OTA + SELinux work |

## 4. Two-stage structure

The MVP is built in two stages so that no work waits on hardware that doesn't have to.

- **Stage 1 — Emulator (no hardware, starts day one).** Everything that is software-correctness rather than physical-truth is front-loaded here, on Cuttlefish (full AOSP virtual device) + the Android Emulator (companion side). Target: ~50–60% of MVP software done and frozen before the first dev unit is powered on.
- **Stage 2 — Hardware (starts when interim adapters / GRD arrive).** Only the things emulation cannot give: real latency, real audio/mic-array, real display optics, power/suspend, performance on the actual SoC.

**Emulation toolchain:** Cuttlefish (`cvd`) for the system layer (boots full AOSP image, SELinux enforcing, A/B + OTA, multiple virtual displays, virtual sensors, pipe-in audio); Android Emulator (AVD) for the companion app + SDK client; recorded multichannel audio files as the mic-array stand-in; transport-abstracted Device API/companion protocol run over **TCP loopback** in emulation, swapped to BLE only on hardware.

## 5. Stage 1 — Emulator milestones (no hardware)

### M0 — Foundations (weeks 0–4)
- T0.1 Stand up repo: build system, CI (Cuttlefish-based), board-config structure, contribution/license files
- T0.2 Build a stripped AOSP image and boot it in Cuttlefish — **complete 2026-06-14** (`sys.boot_completed=1`, `ro.openglass.board=emulator`, SELinux enforcing, no Launcher/SystemUI)
- T0.3 Define Device API v1 AIDL interfaces (write the contract before the code)
- T0.4 Transport-abstraction layer: Device API + companion protocol over a pluggable transport (TCP loopback for emulation, BLE later)
- T0.5 Recorded-audio harness: feed multichannel WAV into the audio HAL as a virtual capture source

### M1 — Boot to one app (weeks 4–10, emulator)
- T1.1 Strip list pass 1: remove launcher/SystemUI/telephony/GMS; boot to a stub primary app in Cuttlefish
- T1.2 `og.compositord` + compositor contract → SurfaceFlinger → Cuttlefish virtual display (layout/glyph logic, depth param ignored)
- T1.3 `og.audiod`: capture from the recorded-audio source → stream to app (pipeline *logic*; real latency deferred to Stage 2)
- T1.4 **Exit: "hello captions" in the emulator** — recorded speech → on-device ASR (host CPU) → caption text on virtual display

### M2 — Device API real (weeks 8–16, emulator)
- T2.1 `og.deviced`: capability discovery, on-device app lifecycle, signed-package loading (ogapps partition)
- T2.2 Companion protocol over TCP-loopback transport: mirror `audio`/`display`/`events` to an off-device client
- T2.3 Open reference companion app skeleton (runs on AVD, talks to Cuttlefish over loopback)
- T2.4 `og.connd` policy logic + `og.powerd` state-machine logic (state transitions testable; real suspend deferred)
- T2.5 `device-api-cts` skeleton; reference captioning app passes it
- T2.6 **Exit: a second, separate app builds against Device API v1 with zero system-layer changes** — written by someone outside the platform team, entirely in emulation. *The single most important checkpoint: it proves the boundary holds before any hardware spend.*

### M3 — Trustworthy, software-correctness parts (weeks 14–22, emulator)
- T3.1 SELinux enforcing across all `og.*` services (fully testable in Cuttlefish)
- T3.2 Local-only mode: SELinux `_local` domains + netfilter backstop + audit log + enforcement-derived state — verify with a packet capture inside the emulator
- T3.3 Safe-mode captioner (statically linked, no shared code) + `og.safetyd` watchdog supervision (kill-and-recover testable on emulator)
- T3.4 A/B OTA via update_engine, owner-held keys, staged rollout + auto-rollback on induced boot failure (Cuttlefish supports A/B)
- T3.5 Power state-machine *logic* and wakelock discipline (policy correctness; physical power deferred)

**Stage 1 exit (all in emulation):** Device API v1 frozen; outside-dev app passes (T2.6); SELinux enforcing; local-only egress block proven by packet capture; safe-mode recovery works; OTA + rollback works; "hello captions" end-to-end on virtual hardware.

## 6. Stage 2 — Hardware milestones (needs silicon)

Runs the same code from Stage 1 on real hardware; adds only what emulation can't validate.

### Hardware track (gates Stage 2)

| # | Task | Notes / blocker |
|---|---|---|
| H1 | Confirm Thundercomm GRD exposes MIPI DSI + BSP panel support | **Hard gate** — blocks display bring-up; ask before PO |
| H2 | Order ~6 Thundercomm AR1 GRD dev units | order spares |
| H3 | Order JBD light-engine eval + waveguide samples | 6–10 wk lead — order same week as H2 |
| H4 | Maker retrofits display onto GRD | frankenstein OK; validates DSI path only |
| H5 | Interim: G1 + Mentra Live as Device API display/audio adapters | brings real display + real BLE + real audio early, before H4 |
| H6 | Obtain full BSP source + signing-key freedom | contractual; needed to re-prove SELinux/OTA on real silicon |

### M4 — Real I/O on interim adapters (when H5 lands)
- T4.1 Swap transport from TCP loopback to **BLE**; re-run companion protocol on G1/Mentra
- T4.2 `og.compositord` real display adapter (G1 BLE display); validate glyph legibility on actual optics
- T4.3 Real microphone capture; first real **latency** measurement vs the 20 ms budget (T1.3's deferred answer)

### M5 — Native SoC bring-up (when GRD + display retrofit land, H1/H4)
- T5.1 Boot the Stage-1 image on the AR1 GRD; re-prove SELinux enforcing + OTA + rollback on real silicon
- T5.2 DSI display path → retrofitted waveguide; "hello captions" on real optics
- T5.3 ASR on the real NPU (not host CPU): performance + power truth
- T5.4 Power state machine against real suspend/resume; thermal behavior

## 7. MVP exit criteria (definition of done)

openGlass MVP is complete when, **on the AR1 dev hardware** (Stage 2), all of these pass — most already green from Stage 1 emulation and merely re-confirmed on silicon:

1. Cold boot to live captions in < 5 s; standby resume < 1 s. *(Stage 2 — timing)*
2. Speak → on-device ASR → caption on display, standalone (no phone, no cloud). *(Stage 1 logic, Stage 2 real I/O)*
3. Device API v1 frozen; an outside-team app runs against it without system-layer changes. *(Stage 1 — T2.6)*
4. Companion protocol works over BLE: reference app receives events and pushes a caption. *(Stage 1 loopback → Stage 2 BLE)*
5. Local-only mode blocks network egress from audio services (audit log + packet capture). *(Stage 1)*
6. Kill the primary app twice → safe-mode captioner takes over within seconds. *(Stage 1)*
7. OTA updates A/B and auto-rolls-back on induced boot failure. *(Stage 1 emulated, Stage 2 re-confirmed)*
8. SELinux enforcing; no service unconfined. *(Stage 1)*

When all eight pass, **product development can begin** on top of a stable Device API. Note items 3, 5, 6, 8 are fully earned in Stage 1 — the boundary and trust guarantees don't wait for hardware.

## 8. Critical path & sequencing

```
STAGE 1 (emulator, day one — no hardware):
  M0 ─► M1 ─► M2 ─► M3(sw parts) ──► Stage 1 exit (~60% of MVP, boundary frozen)

  (in parallel, procurement clock:)
  H1 (DSI gate) ─► H2/H3 order ─► H4 retrofit ─┐
  H5 (G1/Mentra interim) ──────────────────────┤
  H6 (BSP source/keys) ────────────────────────┘

STAGE 2 (hardware, when adapters/GRD arrive):
  H5 ─► M4 (real I/O, latency) ─┐
  H1/H4 ─► M5 (SoC bring-up) ───┴─► MVP exit ─► product build starts
```

- **Stage 1 needs nothing but a Linux box** — start immediately; it de-risks the whole project (especially the T2.6 boundary proof) before a dollar of hardware.
- **H1 is the first procurement gate** — resolve before any PO; start the procurement clock during Stage 1 so hardware arrives as Stage 1 finishes.
- **H5 (interim adapters) is the Stage-2 de-risker** — real display/BLE/audio before the GRD retrofit (H4) is done.
- **H6 blocks the silicon re-proof (M5), not Stage 1** — chase contract terms during Stage 1.

## 9. Team & rough effort

- 2–3 embedded/Android-platform engineers (system layer is the bulk of the work)
- 1 app/SDK engineer (companion protocol, reference apps, CTS)
- Part-time hardware/ME for the retrofit and optics coordination (Stage 2 only)
- Rough calendar: Stage 1 ~3–4 months on emulators (can begin today); Stage 2 ~2–3 months once hardware lands; overlap the procurement clock with Stage 1 so total ≈ 6 months to MVP exit.

## 10. Open questions

1. H1 — DSI exposure on the GRD. Blocks Stage 2 display.
2. 20 ms audio budget — answered only on hardware (M4/T4.3); Stage 1 validates pipeline logic, not timing.
3. BSP source depth and signing-key freedom (H6 — contractual).
4. Interim adapter fidelity — how much of M4 can G1/Mentra validate vs. needing real DSI (M5)?
5. ~~Reference ASR model for the MVP captioner~~ **RESOLVED (2026-06-14):** Whisper-tiny (OpenAI, MIT) via `whisper.cpp`, host-CPU in Stage 1, Qualcomm-AI-Hub-optimized Whisper on the AR1 NPU in Stage 2 (T5.3); ASR kept behind a swappable interface. See [decisions/0001-reference-asr-model.md](decisions/0001-reference-asr-model.md).
6. Cuttlefish fidelity gaps — confirm A/B/OTA and SELinux behave identically enough that Stage 1 green stays green on silicon (M5 re-proof exists for exactly this risk).

## 11. Development methodology: where SDD applies (and where it doesn't)

We use spec-driven development (Spec Kit + OpenSpec), but **not uniformly**. The dividing line is
the **Device API boundary** — the same boundary that separates platform from product separates
the two ways we work. Both tracks operate under the project [constitution](../.specify/memory/constitution.md);
see also [AGENTS.md](../AGENTS.md).

### Below the Device API — system layer: runbook-driven, not Spec Kit

The openGlassOS platform work is **not** run through Spec Kit's generate-and-implement loop. It
is AOSP integration and configuration, carries deep tacit context (SELinux policy, init,
partitions, board configs), and has slow build/boot loops that blunt agent-driven iteration. It
is driven instead by this plan plus task **build-prompts and handoff docs** (the T0.2 runbook is
the template), with decisions captured as ADRs in `docs/decisions/`.

- **Applies to:** `services/` (`og.compositord`, `og.audiod`, `og.deviced`, `og.connd`,
  `og.powerd`, `og.updated`, `og.safetyd`), `system/`, `boards/`, `tools/` — i.e. M1 T1.1–T1.3,
  most of M2, all of M3, and the Stage-2 hardware bring-up.

### The Device API contract itself — spec-first, then OpenSpec

`device-api/` is authored spec-first (AIDL + `protocol/SPEC.md`). While the API is **pre-freeze**
(now, until v1) it is evolved directly. **Once v1 is frozen** (Stage 1 exit, after T2.6), it is
never hand-edited: every change goes through an **OpenSpec change proposal** (delta + rationale +
impact → generate the feats → implement the code delta → archive on merge).

### Above the Device API — application layer: Spec Kit

Everything built **on** the API uses Spec Kit (`constitution → specify → plan → tasks →
implement`): fast iteration, discrete features, a stable interface to target, and often outside
developers.

- **Applies to:** reference apps (`apps/captioner`, `apps/safe-mode`), the companion app
  skeleton (`companion/`), conformance tests (`cts/`), and **all post-MVP product development**.
- **Pilot:** the reference captioner (**T1.4**) is the first Spec Kit pilot — small, app-layer,
  low-risk, and it exercises the constitution before the product build depends on the workflow.

### Trigger summary

| Phase | Track |
|---|---|
| System layer (M1 T1.1–T1.3, M2 services, M3) | Plan + build-prompts/handoffs + ADRs |
| Device API, pre-freeze (now → v1) | Spec-first, edited directly |
| Device API, post-freeze (after T2.6) | **OpenSpec** proposals only |
| Apps / companion / CTS (T1.4 onward) | **Spec Kit** |
| Post-MVP product build | **Spec Kit** (default), OpenSpec for API deltas |
