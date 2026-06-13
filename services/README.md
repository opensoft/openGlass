# services

openGlassOS native system services. Each is C++/Rust, communicates via AIDL/binder, and runs in its own SELinux domain — none run unconfined.

| Service | Role | MVP milestone |
|---|---|---|
| `og.deviced` | Device API host: capability discovery, app lifecycle, companion-protocol endpoint | M2 / T2.1 |
| `og.audiod` | mic-array capture, beamforming frontend, routing policy (asserts local-only audio path) | M1 / T1.3 |
| `og.compositord` | layout → SurfaceFlinger/DSI; implements the compositor contract | M1 / T1.2 |
| `og.connd` | radio-hierarchy policy (BT → Wi-Fi → cellular) | M2 / T2.4 |
| `og.powerd` | device power-state machine (ACTIVE/AWARE/STANDBY/SHIP) | M2 logic / M5 real |
| `og.updated` | A/B OTA orchestration | M3 / T3.4 |
| `og.safetyd` | watchdog supervisor + safe-mode fallback launcher | M3 / T3.3 |

See [docs/architecture/system-layer.md](../docs/architecture/system-layer.md) §4.
