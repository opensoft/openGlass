package one.openglass.device;

import one.openglass.device.LinkType;

/**
 * Connectivity observation and intent. Apps express NEEDS; og.connd decides
 * routing per the radio hierarchy (BT -> Wi-Fi -> cellular). Backed by og.connd.
 */
interface IConnectivity {
    LinkType getActiveLink();
    boolean isOnline();

    /** Hint that the app wants a low-latency link (affects radio policy). Advisory. */
    void requestLowLatency(boolean wanted);
    /** Hint that the app needs cloud reach now (may bring up Wi-Fi/cellular). Advisory. */
    void requestCloud(boolean wanted);
}
