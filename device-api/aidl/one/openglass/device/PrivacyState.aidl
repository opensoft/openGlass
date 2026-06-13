package one.openglass.device;

/**
 * Reported privacy posture. CRITICAL: localOnlyActive is read from the actual
 * enforcement mechanism (SELinux domain + netfilter state), NOT a settings flag.
 * The UI reflects enforcement, not intent. See system-layer.md section 8.
 */
@JavaDerive(toString=true)
parcelable PrivacyState {
    /** True iff audio-handling services are confined to no-network domains. */
    boolean localOnlyActive;
    /** When the current mode took effect (epoch ms). */
    long sinceEpochMs;
}
