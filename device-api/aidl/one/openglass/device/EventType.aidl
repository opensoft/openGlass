package one.openglass.device;

/** Categories of DeviceEvent delivered through IEvents. */
@Backing(type="int")
enum EventType {
    /** Always-on DSP heard the user's name. */
    NAME_CALL = 0,
    /** Always-on DSP classified an environmental sound (see DeviceEvent.detail). */
    SOUND_EVENT = 1,
    /** Wake word detected. */
    WAKE_WORD = 2,
    TOUCH = 10,
    BUTTON = 11,
    GESTURE = 12,
    /** Glasses placed on the face (IMU). */
    ON_FACE = 20,
    OFF_FACE = 21,
}
