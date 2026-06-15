//! Capture backend selection. The backend is chosen by board config
//! (`ro.openglass.audio.capture`) so the same pipeline runs against recorded
//! array audio (emulator), the Cuttlefish mic, or the real HAL (hardware).

use std::sync::Arc;

use crate::audio_service::Inner;

pub mod recorded;

#[derive(Debug)]
pub enum Backend {
    /// Stage-1 default: listen for tools/audio-feeder's OGAC stream on TCP.
    Recorded { port: u16 },
    /// Cuttlefish's built-in virtual mic (mono/stereo). Emulator fallback.
    Cuttlefish,
    /// Real platform audio HAL (mic array). Hardware, Stage 2 / M5.
    Hal,
}

pub fn select_from_props() -> Backend {
    let kind = read_prop("ro.openglass.audio.capture").unwrap_or_else(|| "recorded".to_string());
    match kind.as_str() {
        "recorded" => Backend::Recorded {
            port: read_prop("ro.openglass.audio.capture_port")
                .and_then(|p| p.parse().ok())
                .unwrap_or(7800),
        },
        "cf" => Backend::Cuttlefish,
        "hal" => Backend::Hal,
        other => {
            log::warn!("unknown ro.openglass.audio.capture={other:?}; defaulting to recorded:7800");
            Backend::Recorded { port: 7800 }
        }
    }
}

/// Spawn the capture backend on its own thread. It runs for the life of the
/// process, feeding frames into `inner` as they arrive.
pub fn start(backend: Backend, inner: Arc<Inner>) {
    std::thread::Builder::new()
        .name("ogaudiod-capture".to_string())
        .spawn(move || match backend {
            Backend::Recorded { port } => {
                if let Err(e) = recorded::run(port, inner) {
                    log::error!("recorded capture backend exited: {e:?}");
                }
            }
            Backend::Cuttlefish => {
                log::warn!("cuttlefish mic backend not implemented yet (M1 follow-up)")
            }
            Backend::Hal => log::warn!("HAL mic backend is Stage 2 / M5"),
        })
        .expect("failed to spawn capture thread");
}

/// Small helper around the system-property read (shared with routing).
pub fn read_prop(name: &str) -> Option<String> {
    rustutils::system_properties::read(name).ok().flatten()
}
