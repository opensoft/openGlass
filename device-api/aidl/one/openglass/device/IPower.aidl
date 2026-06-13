package one.openglass.device;

import one.openglass.device.PowerMode;
import one.openglass.device.IStateListener;

/**
 * Power observation. Apps may REQUEST a wake/keep-awake but never FORCE a state;
 * og.powerd owns transitions. Backed by og.powerd.
 */
interface IPower {
    PowerMode getMode();
    int getBatteryPercent();
    boolean isCharging();

    /** Hint that the app needs ACTIVE (e.g. captions on screen). Advisory. */
    void requestActive(boolean active);

    void registerStateListener(IStateListener listener);
    void unregisterStateListener(IStateListener listener);
}
