package one.openglass.device;

import one.openglass.device.PowerMode;
import one.openglass.device.LinkType;
import one.openglass.device.PrivacyState;

/** Aggregated state changes (power, connectivity, privacy). */
oneway interface IStateListener {
    void onPowerModeChanged(PowerMode mode, String wakeReason);
    void onBatteryChanged(int percent, boolean charging);
    void onLinkChanged(LinkType active);
    void onPrivacyChanged(in PrivacyState state);
}
