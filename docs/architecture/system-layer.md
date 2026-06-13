# openGlassOS — System Layer Architecture

*v0.1 draft. The system layer sits between a vendor BSP (below) and applications targeting the [Device API](device-api.md) (above).*

## 1. Scope and design principles

openGlassOS is a stripped-AOSP-based system layer for smart glasses built on application-processor-class SoCs (reference target: Snapdragon AR1-class SoC + optional cellular module + always-on audio DSP).

Principles, in priority order:

1. **Fail-visible, self-recovering.** Assistive wearables are life-adjacent. Any degradation is surfaced to the wearer; a wedged stack recovers to a minimal working state without user action.
2. **Standalone-first.** No system service may hard-depend on phone or cloud connectivity.
3. **Appliance, not phone.** Boot-to-application < 5 s cold, < 1 s from standby. No user-visible Android.
4. **Privacy enforcement by mechanism.** Local-only mode is enforced by kernel/SELinux mechanisms, not application convention. The enforcement design is open and auditable.
5. **Power is the budget.** Every retained service justifies its wakeups. Default-deny for background work.
6. **Applications must not know this layer exists.** All product intelligence lives above the Device API, so the system layer can be replaced (different SoC, future AOSP-XR rebase) without touching applications.

## 2. Platform baseline (reference design)

| Item | Reference | Notes |
|---|---|---|
| SoC | AR1-class application processor on a SOM | board configs support other SoCs |
| AOSP version | pinned per release branch | security patches prioritized over version chasing |
| Cellular (optional) | RedCap-class module, USB-attached | data-only; no telephony stack |
| Always-on DSP | Cortex-M55/NPU-class companion | I2S audio + SPI control + GPIO wake line |
| Display | MIPI DSI microLED waveguide (mono or binocular) | adapters exist for BLE-display devices |

## 3. Partition layout and boot chain

Boot chain (Qualcomm-standard on reference hardware, all stages signature-verified): PBL → XBL → ABL → kernel (AVB 2.0) → init → openGlass services. Rollback protection enforced.

| Partition | A/B? | Contents |
|---|---|---|
| boot / dtbo / vendor_boot | yes | kernel, device tree |
| system | yes | stripped AOSP + system services |
| vendor | yes | BSP HALs, firmware blobs |
| ogapps | yes | application layer + ML models (separate so app OTAs don't reflash system) |
| userdata | no | FBE-encrypted user state |
| persist | no | factory calibration: mic-array geometry, display alignment (binocular), RF trim — never OTA'd, factory-backed-up |
| misc / metadata | no | A/B state, rollback indices |

EROFS for read-only partitions, f2fs for userdata, dm-verity everywhere read-only.

**Boot-to-app budget (< 5 s cold):** kernel+init ~1.5 s → audio HAL + DSP link ~0.5 s → primary application warm ~2 s → display pipeline ~0.5 s. Radio bring-up happens *after* the primary application is live.

## 4. Process model and strip list

**Retained AOSP components:** init, ueventd, logd, servicemanager; SurfaceFlinger (minimal — the openGlass compositor is its only client); audioserver + audio HAL (low-latency tuned); cameraserver + camera HAL; Bluetooth stack (LE-only build, LE Audio/Auracast); wificond + wpa_supplicant + netd; keystore2/Keymint (StrongBox where available); update_engine; trimmed tombstoned.

**Deleted:** Launcher, SystemUI, the Activity/WindowManager stack (no Activities on device), telephony (cellular is data-only — a slim connection daemon replaces rild), WebView, GMS, DRM, printing, IMEs, multi-user, app installer.

**openGlass native services** (C++/Rust, AIDL/binder, one SELinux domain each):

| Service | Role |
|---|---|
| `og.audiod` | mic-array capture, beamforming frontend, routing policy |
| `og.compositord` | layout → SurfaceFlinger/DSI; implements the compositor contract |
| `og.connd` | radio-hierarchy policy (BT → Wi-Fi → cellular) |
| `og.powerd` | device power-state machine |
| `og.updated` | OTA orchestration |
| `og.safetyd` | watchdog supervisor, safe-mode fallback app |
| `og.deviced` | Device API host: capability discovery, app lifecycle, companion-protocol endpoint |

## 5. Audio subsystem

- **Capture:** mic array → SoC audio DSP preprocessing (AEC/beamforming) → low-latency MMAP path → `og.audiod`. Budget: mic-to-app < 20 ms.
- **Always-on:** companion DSP runs detection models while the SoC sleeps; GPIO wake → kernel resume → event delivered to subscribed apps within 300 ms of trigger.
- **Output:** speaker via audio HAL; LE Audio source mode (Auracast broadcast + unicast, hearing-aid streaming).
- **Routing policy** is owned by `og.audiod`, not AOSP policy XML — local-only mode must be able to assert "mic data reaches local consumers only" (§8).

## 6. Power management

| State | What runs |
|---|---|
| ACTIVE | display on, primary app live |
| AWARE | display off, DSP listening, SoC suspended |
| STANDBY | radios low-power, DSP wake-word only |
| SHIP | everything off |

- `og.powerd` owns transitions (IMU on-face detection, touch, DSP events, charger).
- Wakelock discipline: any holder > 5 s outside ACTIVE is logged; dev builds kill it.
- Radio hierarchy (`og.connd`): phone-BT preferred → Wi-Fi → cellular last; cellular module fully powered down when the phone link is healthy.
- Thermal: skin-contact limit ~41 °C; throttle ladder ends at the primary application — the core assistive function is the last thing throttled.

## 7. Boot integrity, security, updates

- AVB 2.0 verified boot, fuse-burned root of trust, rollback protection; dev keys ≠ release keys; no unlocked retail bootloaders.
- FBE on userdata, keys in Keymint/StrongBox.
- SELinux enforcing from the first dev build; one domain per service; no service runs unconfined.
- A/B OTA via update_engine; two payload types (full-stack, and app-partition-only); staged rollout with automatic rollback on boot-loop or primary-app health failure. Device owners hold their own signing keys — the platform never requires Opensoft-signed images.
- Keymint device attestation available to applications.

## 8. Local-only mode (auditable privacy enforcement)

The claim "audio never leaves the device" is enforced by mechanism:

1. **SELinux:** in local-only mode, audio-holding services transition to `_local` domains with no socket permissions toward network domains.
2. **Netfilter backstop:** kernel firewall drops egress from local-domain UIDs; rule changes are audit-logged.
3. **Sync restriction:** off-device sync limited to a paired device that attests the same mode; otherwise store-and-hold.
4. **Audit:** mode transitions and denied egress attempts logged append-only, exportable.
5. **UI truth:** the mode indicator reads actual SELinux domain state, not a settings flag — the display reflects enforcement, not intent.

## 9. Watchdogs, recovery, safe mode

- Hardware WDT pet by `og.safetyd`; repeated hangs → A/B fallback.
- init restart policies with backoff for all services.
- **Safe-mode app:** a statically linked, deliberately minimal fallback (tiny on-device model, plain rendering, direct-to-display if SurfaceFlinger is down), launched when the primary app fails twice in 60 s. It shares no code with the main stack.
- Recovery: minimal rescue image; re-flash from companion app over BLE/Wi-Fi Direct if both slots are unbootable.

## 10. Factory provisioning

Fastboot-based end-of-line: fuse burn, per-device keys, calibration writes to persist (mic geometry, display alignment, RF). Factory test hooks compiled out of retail images.

## 11. Open questions

1. Low-latency audio path: does audioserver MMAP meet the 20 ms budget, or is a direct ALSA bypass needed?
2. LE Audio hearing-aid interop maturity across BSP Bluetooth stacks.
3. AOSP-XR: if Google opens an AOSP-XR base, openGlassOS intends to rebase onto it — the Device API and policies persist; the strip-list work transfers.
