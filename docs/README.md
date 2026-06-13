# openGlass Documentation

openGlass is an open-source platform for building smart glasses — an on-device operating system layer (openGlassOS), a hardware abstraction and Device API, an open hardware reference design, and a phone companion protocol.

## Architecture

- [System Layer Architecture](architecture/system-layer.md) — the openGlassOS on-device platform: boot, partitions, process model, audio, power, security, OTA, recovery
- [Device API](architecture/device-api.md) — the boundary contract: on-device services and the companion protocol; where openGlassOS ends and applications begin

## Project principles

1. **Assistive-grade reliability.** openGlass was born from accessibility use cases. The platform is designed fail-visible and self-recovering: a wearable someone depends on must degrade gracefully, never silently.
2. **Standalone-first.** No platform service may hard-depend on a phone or cloud connection. Connectivity loss is a normal state, not an error.
3. **Appliance, not phone.** Boot-to-app in seconds, aggressive power discipline, no general-purpose Android surface.
4. **Auditable security.** Privacy enforcement (including the clinical/local-only mode mechanism) is open source — verifiable by anyone, not promised by a vendor.
5. **A small, stable boundary.** Everything above the Device API is interchangeable; everything below it is openGlassOS's job. The API is semver'd and does not break within a major version.

## Licensing

- Software: Apache 2.0
- Hardware design files: CERN-OHL-P
- "openGlass" name and logo: trademark of Opensoft (openness of code, not of name)
