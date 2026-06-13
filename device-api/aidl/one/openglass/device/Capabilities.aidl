package one.openglass.device;

/**
 * Static description of what a board offers. Applications query this via
 * IDevice.getCapabilities() and adapt; they never assume. Board configs differ,
 * the Device API does not. See docs/architecture/device-api.md section 4.
 */
@JavaDerive(toString=true)
parcelable Capabilities {
    /** Device API semver implemented by this build, e.g. "1.0.0". */
    String apiVersion;
    /** Board identifier, e.g. "emulator", "ar1-grd". */
    String boardName;

    /** Number of independent displays (1 = monocular, 2 = binocular). */
    int displayCount;
    int displayWidthPx;
    int displayHeightPx;
    /** True if the display stack honors CaptionBlock.depth (vergence). */
    boolean displayDepthCapable;

    /** Microphone channels available on-device (array beamforming needs >1). */
    int micChannels;
    boolean speaker;

    boolean camera;
    boolean cellular;
    /** Always-on DSP present (name-call / sound-event wake while suspended). */
    boolean alwaysOnDsp;
    boolean bluetooth;
    boolean wifi;
}
