# companion

The off-device side of the Device API — for phone/desktop software that pairs with openGlass.

- `lib/` — companion protocol client library (transport-abstracted: TCP loopback in Stage 1, BLE in Stage 2). The reference implementation makers fork for their own apps.
- `reference-app/` — a minimal open reference companion app (runs on Android Emulator in Stage 1) demonstrating pairing, receiving events, and pushing a caption.

This is path 2 of the three application paths (native companion). Ecosystem adapters (path 1) and standalone on-device apps (path 3) live elsewhere. See device-api.md §3.
