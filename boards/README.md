# boards

Per-device board configurations. One Device API and one codebase; many boards. Adding a board is how openGlass comes to new hardware.

| Board | Purpose | Stage |
|---|---|---|
| `emulator/` | Cuttlefish virtual device — the Stage 1 target, no hardware | Stage 1 |
| `ar1-grd/` | AR1-class SOM dev hardware (DSI display, mic array) | Stage 2 |
| `adapter-ble/` | Interim adapter: drives a BLE display device (e.g. off-the-shelf glasses) as an openGlass display backend | Stage 2 / H5 |

A board config supplies: device tree / kernel config, HAL bindings, the compositor display backend, mic/audio routing, and a capability manifest (binocular? camera? cellular? DSP events?) that `og.deviced` reports through the Device API.
