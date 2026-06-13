# cts — Device API Conformance Test Suite

`device-api-cts` validates that an openGlassOS build correctly implements the Device API for the major version it claims. It is the gate for the "openGlass compatible" mark (see TRADEMARK.md).

- Every platform feature added to the Device API must ship with conformance tests here (CONTRIBUTING.md).
- The reference captioning app must pass CTS (MVP M2 / T2.5).
- The decisive MVP checkpoint (M2 / T2.6) is adjacent to CTS: an app written by someone outside the platform team must build and run against the API with zero system-layer changes.

Runs against Cuttlefish in Stage 1, against hardware boards in Stage 2.
