package one.openglass.device;

/** Callback for a capture session opened via IAudio.subscribe(). */
oneway interface IAudioListener {
    /**
     * Delivers a PCM frame. For the low-latency on-device path this is a control
     * signal alongside a shared-memory ring; over the companion face it carries
     * the processed-mono samples directly.
     */
    void onAudioData(in byte[] pcm, long timestampNs);
    void onError(int code, String message);
}
