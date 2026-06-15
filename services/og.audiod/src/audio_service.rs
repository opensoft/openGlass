//! IAudio binder implementation + session registry. Capture frames arrive from
//! the backend thread via `Inner::dispatch_frame`; subscribers are served on
//! whatever thread the binder transaction ran on. State is shared via `Arc`.

use std::collections::HashMap;
use std::sync::atomic::{AtomicI32, Ordering};
use std::sync::{Arc, Mutex};

use binder::{Interface, Strong};
use one_openglass_device::aidl::one::openglass::device::{
    AudioRequest::AudioRequest, IAudio::IAudio, IAudioListener::IAudioListener,
};

use crate::frontend::{self, CaptureFrame};
use crate::routing::RoutingPolicy;

struct Session {
    channels: i32,
    sample_rate: i32,
    listener: Strong<dyn IAudioListener>,
}

pub struct Inner {
    next_id: AtomicI32,
    sessions: Mutex<HashMap<i32, Session>>,
    #[allow(dead_code)]
    routing: RoutingPolicy,
}

impl Inner {
    /// Fan a capture frame out to every active session, converted per its
    /// request. Dead listeners (transport error) are dropped.
    pub fn dispatch_frame(&self, frame: &CaptureFrame) {
        let mut dead: Vec<i32> = Vec::new();
        {
            let sessions = self.sessions.lock().unwrap();
            for (id, s) in sessions.iter() {
                let pcm = if s.channels <= 1 {
                    // Beamformed mono at the requested rate (default path).
                    frontend::to_mono_pcm16(frame, s.sample_rate.max(8000) as u32)
                } else {
                    // Raw N-channel array — on-device only, no resample.
                    frame.interleaved.clone()
                };
                if let Err(e) = s.listener.onAudioData(&pcm, frame.timestamp_ns) {
                    log::warn!("session {id}: listener error {e:?}; dropping");
                    dead.push(*id);
                }
            }
        }
        if !dead.is_empty() {
            let mut sessions = self.sessions.lock().unwrap();
            for id in dead {
                sessions.remove(&id);
            }
        }
    }
}

#[derive(Clone)]
pub struct AudioService {
    inner: Arc<Inner>,
}

impl AudioService {
    pub fn new() -> Self {
        let routing = RoutingPolicy::new();
        log::info!("local-only mode active at boot: {}", routing.local_only_active());
        AudioService {
            inner: Arc::new(Inner {
                next_id: AtomicI32::new(1),
                sessions: Mutex::new(HashMap::new()),
                routing,
            }),
        }
    }

    /// Shared state handle for the capture backend thread.
    pub fn inner(&self) -> Arc<Inner> {
        self.inner.clone()
    }
}

impl Interface for AudioService {}

impl IAudio for AudioService {
    fn subscribe(
        &self,
        request: &AudioRequest,
        listener: &Strong<dyn IAudioListener>,
    ) -> binder::Result<i32> {
        let id = self.inner.next_id.fetch_add(1, Ordering::SeqCst); // >0 per contract
        self.inner.sessions.lock().unwrap().insert(
            id,
            Session {
                channels: request.channels,
                sample_rate: request.sampleRate,
                listener: listener.clone(),
            },
        );
        log::info!(
            "subscribe -> session {id} ({}ch {}Hz lowLatency={})",
            request.channels,
            request.sampleRate,
            request.lowLatency
        );
        Ok(id)
    }

    fn unsubscribe(&self, session_id: i32) -> binder::Result<()> {
        if self.inner.sessions.lock().unwrap().remove(&session_id).is_some() {
            log::info!("unsubscribe session {session_id}");
        }
        Ok(())
    }

    fn speak(&self, text: &str) -> binder::Result<()> {
        // On-device TTS lands in a later milestone; the T1.3 capture path does
        // not depend on it. Logged rather than errored so callers aren't broken.
        log::warn!("speak() deferred (not yet implemented): {text:?}");
        Ok(())
    }

    fn setLeAudioRouting(&self, enabled: bool) -> binder::Result<()> {
        log::warn!("setLeAudioRouting({enabled}) deferred (not yet implemented)");
        Ok(())
    }
}
