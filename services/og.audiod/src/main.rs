//! og.audiod — openGlassOS microphone capture + audio routing service.
//!
//! Implements the Device API `IAudio` interface (subscribe to capture, speak,
//! LE-audio routing). In Stage 1 it captures from the recorded backend
//! (tools/audio-feeder over loopback TCP) and streams beamformed-mono PCM to
//! subscribers — the audio half of the M1 "hello captions" path.

mod audio_service;
mod capture;
mod frontend;
mod ogac;
mod routing;

use binder::BinderFeatures;
use log::LevelFilter;
use one_openglass_device::aidl::one::openglass::device::IAudio::BnAudio;

/// AIDL service instance name: `<descriptor>/<instance>`.
const SERVICE_NAME: &str = "one.openglass.device.IAudio/default";

fn main() {
    logger::init(
        logger::Config::default()
            .with_tag_on_device("og.audiod")
            .with_max_level(LevelFilter::Info),
    );
    log::info!("og.audiod starting");

    binder::ProcessState::start_thread_pool();

    let service = audio_service::AudioService::new();

    // Start capture before registering, so frames are flowing the moment an app
    // subscribes.
    let backend = capture::select_from_props();
    log::info!("capture backend: {backend:?}");
    capture::start(backend, service.inner());

    let binder = BnAudio::new_binder(service, BinderFeatures::default());
    binder::add_service(SERVICE_NAME, binder.as_binder())
        .expect("failed to register IAudio with servicemanager");
    log::info!("registered {SERVICE_NAME}");

    binder::ProcessState::join_thread_pool();
    log::error!("binder thread pool exited; og.audiod stopping");
}
