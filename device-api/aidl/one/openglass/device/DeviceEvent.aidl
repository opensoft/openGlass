package one.openglass.device;

import one.openglass.device.EventType;

@JavaDerive(toString=true)
parcelable DeviceEvent {
    EventType type;
    /** Monotonic timestamp (nanoseconds), aligned with audio timestamps. */
    long timestampNs;
    /** Type-specific payload, e.g. sound label "siren", button id, gesture name. */
    String detail;
    /** Detector confidence 0..1, or -1 if not applicable. */
    float confidence = -1.0f;
    /** Direction of arrival in degrees (0 = ahead), or -1 if unknown. */
    int directionDeg = -1;
}
