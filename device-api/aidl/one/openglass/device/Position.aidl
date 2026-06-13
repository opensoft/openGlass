package one.openglass.device;

import one.openglass.device.Anchor;

/**
 * Placement of a caption block. Meaning of x/y depends on anchor.
 * Boards that cannot honor an anchor (e.g. a BLE display) degrade gracefully:
 * WORLD/OFFSCREEN fall back to a sensible DISPLAY position.
 */
@JavaDerive(toString=true)
parcelable Position {
    Anchor anchor = Anchor.DISPLAY;
    float x;
    float y;
}
