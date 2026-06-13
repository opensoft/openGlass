package one.openglass.device;

/** Reference point a CaptionBlock Position is relative to. */
@Backing(type="int")
enum Anchor {
    /** Fixed region of the display (x,y are normalized 0..1). */
    DISPLAY = 0,
    /** Anchored to a world point / detected face (x,y in degrees of FoV). */
    WORLD = 1,
    /** Off-view: render as a directional indicator (x = bearing degrees). */
    OFFSCREEN = 2,
}
