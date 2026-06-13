package one.openglass.device;

import one.openglass.device.Capabilities;

/**
 * Entry point of the Device API. Registered with servicemanager as
 * "one.openglass.device.IDevice". Sub-interfaces (IAudio, IDisplay, IEvents,
 * IPower, IConnectivity, IPrivacy, IAppManager) are obtained from servicemanager
 * by their own names; this interface provides discovery and versioning.
 */
interface IDevice {
    /** Device API semver this build implements. */
    String getApiVersion();
    /** What this board offers — query and adapt, never assume. */
    Capabilities getCapabilities();
}
