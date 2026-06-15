//! Audio routing policy. og.audiod owns routing (not AOSP audio-policy XML) so it
//! can assert the local-only guarantee in process. Defence-in-depth: the binding
//! enforcement is the SELinux `_local` domains + the netfilter backstop
//! (system-layer.md §8 / constitution Art. IV); this is the in-process check.

pub struct RoutingPolicy;

impl RoutingPolicy {
    pub fn new() -> Self {
        RoutingPolicy
    }

    /// Local-only (clinical/privacy) mode. While active, captured audio must not
    /// reach any network sink. Set via the privacy service / persisted property.
    pub fn local_only_active(&self) -> bool {
        crate::capture::read_prop("persist.openglass.privacy.local_only").as_deref() == Some("1")
    }

    /// The recorded backend is an inbound loopback test *source*, never an egress
    /// sink, so capture ingest is always allowed. Any future network *export* of
    /// captured audio (companion / cloud tiers) must gate on this first.
    #[allow(dead_code)]
    pub fn may_open_network_sink(&self) -> bool {
        !self.local_only_active()
    }
}
