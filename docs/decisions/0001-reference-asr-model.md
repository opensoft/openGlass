# ADR 0001 — Reference ASR model for the MVP captioner

- **Status:** Accepted
- **Date:** 2026-06-14
- **Resolves:** MVP-PLAN.md open question #5
- **Affects:** `apps/captioner/` (M1 / T1.4), `services/og.audiod` (M1 / T1.3), Stage-2 NPU bring-up (T5.3)

## Decision

The MVP reference captioner uses **Whisper-tiny (OpenAI, MIT license)**, run via
**`whisper.cpp` (MIT)** on host CPU in Stage 1. The ASR engine is placed **behind a
narrow interface** in `apps/captioner/` so the model is a swappable component, not a
load-bearing dependency.

## Context

The captioner's job in the MVP is to **prove the audio→display path** (recorded speech →
on-device ASR → caption on the virtual display), not to be the best transcriber. The model
must be:

- license-clean for an Apache-2.0 repo (permissive: MIT/BSD/Apache),
- small enough to run on-device (host CPU in Stage 1, the AR1 NPU in Stage 2),
- a clear path onto the Snapdragon AR1 NPU for T5.3.

## Options considered

| Option | License | Streaming | NPU path on AR1 (Snapdragon) | Verdict |
|---|---|---|---|---|
| **Whisper-tiny** (OpenAI) | MIT | Batch-only (~30s windows; ~1–2s via streaming wrappers) | **Turnkey** — Qualcomm AI Hub ships pre-optimized, quantized Whisper for Snapdragon NPUs (toolchain BSD-3) | **Chosen** |
| sherpa-onnx streaming Zipformer (Next-gen Kaldi) | Apache-2.0 | **Streaming-native** | DIY via ONNX Runtime QNN execution provider | Designated streaming-upgrade path |
| Moonshine-tiny (English) | MIT (English only; other langs non-commercial) | Streaming (v2) | DIY | Benchmark candidate, not adopted |
| Vosk | Apache-2.0 | Streaming | Poor (Kaldi-based) | Rejected |

## Rationale

The decisive factor is the target silicon. The AR1 is a Snapdragon, and Qualcomm's AI Hub
ships **pre-optimized, quantized Whisper models built for Snapdragon NPUs**, which directly
de-risks T5.3 ("ASR on the real NPU"). Combined with `whisper.cpp` making Stage-1 host-CPU
bring-up trivial, Whisper gives the lowest-risk path to **both** T1.4 (emulator) and T5.3
(silicon). MIT is fully Apache-2.0-compatible.

## Consequences

- **Known limitation:** Whisper is batch-only. True live captioning needs a chunked/streaming
  wrapper (~1–2s latency). Acceptable for the MVP proof; revisit for the product.
- **ASR behind an interface:** the captioner must not hardcode Whisper. This keeps the model
  swappable and is consistent with the platform's small-stable-boundary philosophy.
- **Designated streaming upgrade:** if/when true low-latency streaming becomes a hard
  requirement, prototype **sherpa-onnx streaming Zipformer (Apache-2.0)** behind the same
  interface.
- **Out of scope (separate layer):** Thinking Machines Lab's TML-Interaction-Small (276B MoE,
  cloud, full-duplex conversational *interaction* model — announced May 2026, closed preview)
  is **not** an on-device ASR and cannot replace this. It is a future, optional,
  application-layer / cloud-tier experiment (a conversational-assistant feature), to be
  evaluated when its research preview opens. It must sit outside local-only mode and behind
  explicit consent. Tracked as a backlog item, not an MVP dependency.
