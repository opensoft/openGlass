# apps

Reference on-device applications. These prove the platform paths; they are intentionally minimal, not products.

| App | Purpose | Milestone |
|---|---|---|
| `captioner/` | Basic on-device ASR → caption via the compositor contract. Proves the audio→display path end to end. Runs host-CPU in Stage 1, real NPU in Stage 2. | M1 / T1.4 |
| `safe-mode/` | Deliberately minimal, statically linked fallback captioner with **no shared code** with `captioner/`. Launched by `og.safetyd` when the primary app fails. A bug must not take down both. | M3 / T3.3 |

The reference ASR model must be license-clean (Apache-2.0-compatible) — see MVP-PLAN.md open question #5.
