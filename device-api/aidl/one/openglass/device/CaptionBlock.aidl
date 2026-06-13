package one.openglass.device;

import one.openglass.device.Position;

/**
 * The compositor contract — the ONLY path to the display. Identical across all
 * display backends (DSI waveguide, BLE display, emulator virtual display,
 * phone-screen preview), so applications are portable across radically
 * different hardware. See docs/architecture/device-api.md section 2.
 */
@JavaDerive(toString=true)
parcelable CaptionBlock {
    /** Logical source, e.g. a speaker id. Lets the compositor group/thread. */
    String sourceId;
    /** Optional leading glyph for speaker tagging (e.g. a triangle). May be empty. */
    String glyph;
    String text;

    Position position;
    /**
     * Vergence depth in meters for spatially-anchored captions.
     * Ignored on monocular / BLE / emulator displays (see Capabilities).
     * 0 = let the compositor choose.
     */
    float depth = 0.0f;

    /** Style bitmask — see IDisplay.STYLE_* constants. */
    int style = 0;
    /** Auto-clear after this many ms. 0 = persist until replaced/cleared. */
    int ttlMs = 0;
}
