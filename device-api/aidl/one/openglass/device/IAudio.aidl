package one.openglass.device;

import one.openglass.device.AudioRequest;
import one.openglass.device.IAudioListener;

/** Microphone capture and speaker output. Backed by og.audiod. */
interface IAudio {
    /** Opens a capture session; returns a session id (>0) or throws. */
    int subscribe(in AudioRequest request, IAudioListener listener);
    void unsubscribe(int sessionId);

    /** Speak text via on-device TTS (if Capabilities.speaker). */
    void speak(String text);

    /**
     * Route output to a paired LE Audio sink (hearing aid / earbuds).
     * Interoperability control, not a hearing benefit.
     */
    void setLeAudioRouting(boolean enabled);
}
