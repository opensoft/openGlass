package one.openglass.device;

import one.openglass.device.IEventListener;
import one.openglass.device.EventType;

/** DSP detections, input, and on-face state. Backed by og.deviced/og.safetyd. */
interface IEvents {
    /** Subscribe to all event types. */
    void register(IEventListener listener);
    void unregister(IEventListener listener);

    /**
     * Enable an always-on detector while suspended (e.g. NAME_CALL, SOUND_EVENT).
     * No-op on boards without Capabilities.alwaysOnDsp.
     */
    void enableDetector(EventType type, boolean enabled);
}
