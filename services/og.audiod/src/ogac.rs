//! OGAC capture-stream wire format (device-internal test seam).
//!
//! Mirrors `tools/audio-feeder/src/captureStream.ts`. The host feeder is the TCP
//! client; og.audiod's recorded backend is the server. Stream layout:
//!
//! ```text
//! header: "OGAC"(4) | version u8 | format u8 (0=pcm16le,1=f32le)
//!         | channels u16 BE | sampleRate u32 BE              (12 bytes)
//! frame : length u32 BE (= 8 + payload) | timestampNs u64 BE | interleaved PCM
//! ```

use std::io::Read;

use anyhow::{bail, Result};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SampleFormat {
    Pcm16,
    F32,
}

#[derive(Debug, Clone, Copy)]
pub struct StreamInfo {
    pub format: SampleFormat,
    pub channels: u16,
    pub sample_rate: u32,
}

const MAGIC: &[u8; 4] = b"OGAC";
const VERSION: u8 = 1;

/// Reads and validates the 12-byte stream header.
pub fn read_header<R: Read>(r: &mut R) -> Result<StreamInfo> {
    let mut h = [0u8; 12];
    r.read_exact(&mut h)?;
    if &h[0..4] != MAGIC {
        bail!("bad capture-stream header (magic mismatch)");
    }
    if h[4] != VERSION {
        bail!("unsupported capture-stream version {}", h[4]);
    }
    let format = match h[5] {
        0 => SampleFormat::Pcm16,
        1 => SampleFormat::F32,
        x => bail!("unknown sample format {x}"),
    };
    Ok(StreamInfo {
        format,
        channels: u16::from_be_bytes([h[6], h[7]]),
        sample_rate: u32::from_be_bytes([h[8], h[9], h[10], h[11]]),
    })
}

/// Reads one frame. Returns `Ok(None)` on a clean end-of-stream (no partial
/// frame), `Err` on a truncated/corrupt frame.
pub fn read_frame<R: Read>(r: &mut R) -> Result<Option<(i64, Vec<u8>)>> {
    let mut len_buf = [0u8; 4];
    if !read_fully_or_eof(r, &mut len_buf)? {
        return Ok(None);
    }
    let len = u32::from_be_bytes(len_buf) as usize;
    if len < 8 {
        bail!("frame length {len} shorter than the 8-byte timestamp");
    }
    let mut ts_buf = [0u8; 8];
    r.read_exact(&mut ts_buf)?;
    let mut payload = vec![0u8; len - 8];
    r.read_exact(&mut payload)?;
    Ok(Some((i64::from_be_bytes(ts_buf), payload)))
}

/// Fills `buf`, returning `Ok(false)` only if EOF arrives before the first byte
/// (a clean stream boundary) and `Err` if EOF arrives mid-buffer.
fn read_fully_or_eof<R: Read>(r: &mut R, buf: &mut [u8]) -> Result<bool> {
    let mut filled = 0;
    while filled < buf.len() {
        match r.read(&mut buf[filled..])? {
            0 if filled == 0 => return Ok(false),
            0 => bail!("unexpected EOF after {filled} of {} bytes", buf.len()),
            n => filled += n,
        }
    }
    Ok(true)
}

#[cfg(test)]
pub fn write_header(info: &StreamInfo) -> Vec<u8> {
    let mut v = Vec::with_capacity(12);
    v.extend_from_slice(MAGIC);
    v.push(VERSION);
    v.push(match info.format {
        SampleFormat::Pcm16 => 0,
        SampleFormat::F32 => 1,
    });
    v.extend_from_slice(&info.channels.to_be_bytes());
    v.extend_from_slice(&info.sample_rate.to_be_bytes());
    v
}

#[cfg(test)]
pub fn write_frame(timestamp_ns: i64, payload: &[u8]) -> Vec<u8> {
    let len = (8 + payload.len()) as u32;
    let mut v = Vec::with_capacity(4 + len as usize);
    v.extend_from_slice(&len.to_be_bytes());
    v.extend_from_slice(&timestamp_ns.to_be_bytes());
    v.extend_from_slice(payload);
    v
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    #[test]
    fn header_roundtrip() {
        let info = StreamInfo { format: SampleFormat::Pcm16, channels: 8, sample_rate: 16000 };
        let bytes = write_header(&info);
        let got = read_header(&mut Cursor::new(bytes)).unwrap();
        assert_eq!(got.channels, 8);
        assert_eq!(got.sample_rate, 16000);
        assert_eq!(got.format, SampleFormat::Pcm16);
    }

    #[test]
    fn bad_magic_rejected() {
        let mut bad = write_header(&StreamInfo {
            format: SampleFormat::F32,
            channels: 1,
            sample_rate: 16000,
        });
        bad[0] = b'X';
        assert!(read_header(&mut Cursor::new(bad)).is_err());
    }

    #[test]
    fn frames_roundtrip_and_eof() {
        let mut stream = Vec::new();
        stream.extend_from_slice(&write_frame(1_000, &[1, 2, 3, 4]));
        stream.extend_from_slice(&write_frame(2_000, &[5, 6]));
        let mut cur = Cursor::new(stream);

        let (ts0, p0) = read_frame(&mut cur).unwrap().unwrap();
        assert_eq!(ts0, 1_000);
        assert_eq!(p0, vec![1, 2, 3, 4]);

        let (ts1, p1) = read_frame(&mut cur).unwrap().unwrap();
        assert_eq!(ts1, 2_000);
        assert_eq!(p1, vec![5, 6]);

        // Clean end of stream.
        assert!(read_frame(&mut cur).unwrap().is_none());
    }

    #[test]
    fn truncated_frame_errors() {
        // Declares a 4-byte payload but only supplies 2.
        let mut stream = Vec::new();
        stream.extend_from_slice(&(8u32 + 4).to_be_bytes());
        stream.extend_from_slice(&100i64.to_be_bytes());
        stream.extend_from_slice(&[1, 2]);
        assert!(read_frame(&mut Cursor::new(stream)).is_err());
    }
}
