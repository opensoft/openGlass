package one.openglass.device;

import one.openglass.device.PrivacyState;

/**
 * Local-only mode control and audit. Enforcement is by mechanism (SELinux
 * domains + netfilter), not by this interface — IPrivacy requests a transition
 * and reports the ENFORCED state. See system-layer.md section 8.
 */
interface IPrivacy {
    PrivacyState getState();

    /**
     * Request entry/exit of local-only mode. Returns the resulting enforced
     * state (which an app should treat as authoritative over its own request).
     */
    PrivacyState setLocalOnly(boolean enabled);

    /** Export the append-only audit log (mode changes, denied egress) as bytes. */
    byte[] exportAuditLog();
}
