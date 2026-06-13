package one.openglass.device;

/**
 * Audio capture request. NOTE: raw multi-channel array audio is on-device only;
 * the companion (off-device) face exposes processed mono only. The low-latency
 * on-device path uses shared memory under the hood — this request configures it.
 */
@JavaDerive(toString=true)
parcelable AudioRequest {
    int sampleRate = 16000;
    /** 1 = beamformed mono (default), >1 = raw array (on-device, if available). */
    int channels = 1;
    /** Request the low-latency path (targets the <20ms budget). */
    boolean lowLatency = true;
}
