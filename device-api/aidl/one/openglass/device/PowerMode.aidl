package one.openglass.device;

/** Device power states. See docs/architecture/system-layer.md section 6. */
@Backing(type="int")
enum PowerMode {
    ACTIVE = 0,
    AWARE = 1,
    STANDBY = 2,
    SHIP = 3,
}
