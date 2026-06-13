package one.openglass.device;

/** Active connectivity link, in the platform's preference order. */
@Backing(type="int")
enum LinkType {
    NONE = 0,
    BLUETOOTH = 1,
    WIFI = 2,
    CELLULAR = 3,
}
