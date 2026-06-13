# openGlass Companion Protocol — v1 (draft)

The off-device face of the [Device API](../../docs/architecture/device-api.md). It exposes the same capabilities as the on-device AIDL surface to software running on a phone, desktop, or cloud bridge. Transport-abstracted: **TCP loopback** in Stage 1 (no radios), **BLE** in Stage 2; the message layer is identical across transports.

## 1. Design rules

- Same capability model as AIDL — `audio`, `display`, `events`, `power`, `connectivity`, `privacy`, `apps`. A capability on one face exists on the other, subject to transport limits.
- **Transport limit:** raw multi-channel array audio is on-device only. Over the companion protocol, `audio` carries processed **mono** only.
- No platform/Android types on the wire — the protocol is implementable by any client (the reference companion app, a maker's own app, a test harness).
- Versioned: the major version is negotiated in the handshake; mixed-version peers use the intersection.

## 2. Framing

Length-prefixed, tagged frames: a 4-byte big-endian unsigned length `N`, then `N` bytes of frame body. The body's first byte is a **type tag**; the remaining `N-1` bytes are the payload.

- `0x00` JSON — payload is UTF-8 JSON (control: hello/req/res/evt/bye).
- `0x01` AUDIO — payload is an 8-byte big-endian nanosecond timestamp followed by PCM16-LE samples.

Tagging every frame (not just audio) keeps a single uniform code path across transports. JSON is used for control clarity in v1; a compact binary control encoding may be added in a later minor version behind the handshake.

Every message object has:

```json
{ "t": "<type>", "id": <int optional>, "cap": "<capability>", ... }
```

`t` = message type, `cap` = capability namespace, `id` = correlation id for request/response.

## 3. Handshake

On connect, peers exchange `hello` before anything else.

```
client -> device:  {"t":"hello","proto":1,"client":"reference-app/0.1"}
device -> client:  {"t":"hello","proto":1,"device":"og.deviced/0.1",
                    "apiVersion":"1.0.0-draft","capabilities":{...}}
```

`proto` is the protocol major version; the session uses `min(client, device)`. `capabilities` mirrors the AIDL `Capabilities` parcelable. If majors are incompatible, the device sends `{"t":"bye","reason":"proto"}` and closes.

## 4. Request / response / event

- **Request:** client → device, carries `id`. Example (privacy):
  `{"t":"req","cap":"privacy","id":7,"op":"setLocalOnly","enabled":true}`
- **Response:** device → client, echoes `id`:
  `{"t":"res","id":7,"ok":true,"state":{"localOnlyActive":true,"sinceEpochMs":...}}`
- **Event:** device → client, no `id` (subscribe first):
  `{"t":"evt","cap":"events","event":{"type":"NAME_CALL","timestampNs":...,"confidence":0.92,"directionDeg":-1}}`

Errors: `{"t":"res","id":7,"ok":false,"code":<int>,"msg":"..."}`.

## 5. Capability operations (v1)

| cap | ops (client→device) | events (device→client) |
|---|---|---|
| `display` | `submitBlock`, `clearBlock`, `clearSource`, `clearAll` | — |
| `audio` | `subscribe` (mono), `unsubscribe`, `speak`, `setLeAudioRouting` | binary audio frames (tag `0x01`: 8-byte ns timestamp + PCM16) |
| `events` | `register`, `unregister`, `enableDetector` | `NAME_CALL`, `SOUND_EVENT`, `WAKE_WORD`, `TOUCH`, `BUTTON`, `GESTURE`, `ON_FACE`, `OFF_FACE` |
| `power` | `getMode`, `requestActive` | `powerMode`, `battery` |
| `connectivity` | `getActiveLink`, `requestLowLatency`, `requestCloud` | `link` |
| `privacy` | `getState`, `setLocalOnly`, `exportAuditLog` | `privacy` |
| `apps` | `listApps`, `start`, `stop`, `setPrimary` | — |

`submitBlock` payload mirrors the `CaptionBlock` parcelable (`sourceId`, `glyph`, `text`, `position{anchor,x,y}`, `depth`, `style`, `ttlMs`).

## 6. Transports

- **TCP loopback (Stage 1):** device listens on `127.0.0.1:7878`; the reference app (on the Android emulator) connects through the standard emulator host loopback. Implemented by `tools/loopback/`.
- **BLE (Stage 2):** a GATT service (UUID TBD) with a control characteristic (the JSON message stream, fragmented to MTU) and a notify characteristic for events/audio. Same message bytes as TCP.

The client library in `companion/lib/` hides the transport entirely; application code is identical across both.
