//! Recorded-capture backend (MVP task T0.5 consumer). og.audiod is the TCP
//! *server*; the host `tools/audio-feeder` connects in (port-forwarded into
//! Cuttlefish via `adb forward tcp:7800 tcp:7800`) and streams OGAC frames.

use std::net::{TcpListener, TcpStream};
use std::sync::Arc;

use anyhow::Result;
use std::io::BufReader;

use crate::audio_service::Inner;
use crate::frontend::CaptureFrame;
use crate::ogac;

pub fn run(port: u16, inner: Arc<Inner>) -> Result<()> {
    let listener = TcpListener::bind(("127.0.0.1", port))?;
    log::info!("recorded-capture backend listening on 127.0.0.1:{port}");
    for stream in listener.incoming() {
        match stream {
            Ok(s) => {
                log::info!("audio-feeder connected: {:?}", s.peer_addr().ok());
                if let Err(e) = handle(s, &inner) {
                    log::warn!("feeder connection ended: {e:?}");
                }
            }
            Err(e) => log::warn!("accept error: {e:?}"),
        }
    }
    Ok(())
}

fn handle(stream: TcpStream, inner: &Arc<Inner>) -> Result<()> {
    let mut r = BufReader::new(stream);
    let info = ogac::read_header(&mut r)?;
    log::info!(
        "capture stream: {}ch {}Hz {:?}",
        info.channels,
        info.sample_rate,
        info.format
    );
    let mut frames: u64 = 0;
    while let Some((timestamp_ns, interleaved)) = ogac::read_frame(&mut r)? {
        let frame = CaptureFrame {
            timestamp_ns,
            format: info.format,
            channels: info.channels,
            sample_rate: info.sample_rate,
            interleaved,
        };
        inner.dispatch_frame(&frame);
        frames += 1;
    }
    log::info!("capture stream ended after {frames} frames");
    Ok(())
}
