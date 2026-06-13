# The Device API — openGlassOS Boundary Contract

*v0.1 draft. The Device API is where openGlassOS ends and applications begin. It is deliberately small, versioned (semver — no breaking changes within a major version), and has two faces exposing the same capabilities.*

## 1. Two faces, one contract

**On-device (AIDL/binder):** for applications running on the glasses themselves — native services or sandboxed apps. This is the path standalone products use.

**Companion protocol (BLE / Wi-Fi):** the same capabilities exposed to off-device software — a phone app, a desktop tool, a cloud bridge. Documented wire protocol; any client may implement it.

A capability available on one face is available on the other (subject to transport limits — e.g., raw 8-channel mic audio is on-device only; beamformed mono streams over the companion protocol).

## 2. Capability surface (v1)

| Capability | Summary |
|---|---|
| `audio` | subscribe to mic streams (raw array on-device; processed streams remotely); speaker/TTS output; LE Audio routing |
| `display` | submit content via the **compositor contract**: `submitBlock(sourceId, glyph, text, position, depth, style)` — depth ignored on monocular/BLE displays |
| `events` | always-on DSP detections (named-sound, wake), touch, buttons, IMU gestures, on-face state |
| `camera` | frame access with explicit per-app grants (hardware-indicated when active) |
| `power` | state observation, wake reasons, battery; apps may *request*, never force, state transitions |
| `connectivity` | link state, radio-hierarchy position; apps express needs ("low-latency stream"), `og.connd` decides routing |
| `privacy` | local-only mode state (read from enforcement, not settings), attestation, audit-log export |
| `apps` | lifecycle: install/start/stop of on-device applications (signed packages in the ogapps partition) |

## 3. The three application paths

1. **Ecosystem adapter (e.g., MentraOS).** An adapter *agent* runs as an ordinary on-device app, translating an ecosystem's protocol onto the Device API. The MentraOS agent lives in-tree as one adapter among possible others. Adapters are guests, not dependencies: openGlassOS builds and runs with zero adapters installed.
2. **Native companion.** A maker's own phone/desktop app speaks the companion protocol directly. An open reference companion app exists to fork.
3. **Standalone.** Everything on-device against the AIDL surface; no phone required. (This is the path the platform's reliability guarantees are designed around.)

## 4. Rules that keep the boundary honest

- Nothing above the Device API may reach below it — no app touches HALs, sockets to vendor daemons, or sysfs.
- Nothing below the boundary may depend on anything above it — the system layer boots to a useful (safe-mode) state with zero applications installed.
- The compositor contract is the only path to the display; it is identical across display backends (DSI waveguide, BLE display devices, phone-screen preview), so applications are portable across radically different hardware.
- Capability discovery, not assumption: apps query what the device offers (binocular? camera? cellular? DSP events?) and adapt. Board configs differ; the API does not.
- No Android types or platform idioms cross the boundary — keeps the contract implementable on non-AOSP bases (RTOS-class devices via the companion face; a future AOSP-XR rebase; simulation/test harnesses).

## 5. Versioning and compatibility

- Semver: `device-api@1.x` additions are minor; breaking changes require a major and a deprecation window of one full minor cycle.
- The companion protocol carries the API version in the handshake; mixed-version pairs negotiate the intersection.
- Conformance: a test suite (`device-api-cts`) validates an implementation; "openGlass compatible" branding requires passing it (trademark-enforced, code Apache-licensed).
