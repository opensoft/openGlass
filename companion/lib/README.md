# @openglass/companion

The off-device client library for the openGlass [companion protocol](../../device-api/protocol/SPEC.md) — **transport-abstracted** (MVP task T0.4).

This is the seam that makes the companion protocol independent of how bytes move: TCP loopback in Stage 1 (no radios), BLE in Stage 2, or any other byte pipe. Framing, session, and client logic never change when the transport does.

## Layers

```
DeviceClient            high-level typed API (one method per capability)
  └─ ClientSession      handshake, request/response correlation, event+audio dispatch
       └─ framing       length-prefixed tagged frames (FrameReader reassembles)
            └─ Transport byte pipe — TcpClientTransport | BleTransport(Stage 2) | test double
```

`DeviceSession` is the server-side counterpart: the `MockDevice` (used in tests + the demo) and, eventually, the real on-device `og.deviced` companion endpoint implement the same behavior.

## Run it (no hardware)

```bash
cd companion/lib
npm install
npm test      # builds, then runs framing unit tests + TCP-loopback integration tests
npm run demo  # mock device + client over loopback: handshake, caption, event
```

Tests use Node's built-in test runner and `node:net` only — **no runtime dependencies**, Apache-clean.

## Swapping transport

Application code is identical across transports — only the constructor changes:

```ts
import { DeviceClient, TcpClientTransport } from '@openglass/companion';

const client = new DeviceClient(new TcpClientTransport('127.0.0.1', 7878)); // Stage 1
// const client = new DeviceClient(new BleTransport({ deviceId })); // Stage 2

const caps = await client.connect();
await client.submitBlock({ sourceId: 'spk1', glyph: '▲', text: 'hello captions' });
client.onEvent((e) => console.log(e));
```

## Notes

- Raw multi-channel array audio is on-device only; this client receives **processed mono** (SPEC §1).
- `setLocalOnly()` returns the **enforced** state, which is authoritative over the request (the device reads it from the actual SELinux/netfilter mechanism, not a flag).
- An Android/Kotlin port for the AVD reference app can wrap the same `Transport` interface; the framing and message contract are language-independent.
