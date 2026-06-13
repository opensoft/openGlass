# device-api

The Device API — the versioned boundary contract between openGlassOS and applications. See [docs/architecture/device-api.md](../docs/architecture/device-api.md).

## Contents (M0 onward)

- `aidl/` — on-device interface definitions (`og.audiod`, `og.compositord`, `og.deviced`, `og.connd`, `og.powerd`, privacy/events surfaces). Versioned as a stable AIDL interface.
- `protocol/` — the companion protocol (off-device face): wire format + version handshake, transport-abstracted (TCP loopback in Stage 1, BLE in Stage 2).
- `VERSION` — current Device API semver. No breaking changes within a major version.

**This is the highest-scrutiny directory in the repo.** Changes here require an issue first (see CONTRIBUTING.md).
