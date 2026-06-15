//! Capture frontend: turns a raw N-channel array frame into what a subscriber
//! requested. For the default mono request this is a **placeholder beamformer**
//! (channel average) plus a linear resample to the requested rate.
//!
//! This is Stage-1 *pipeline logic* only. Real beamforming geometry and the
//! <20 ms latency budget are validated on hardware (MVP-PLAN §6, M4/T4.3); the
//! seam here is where a true beamforming/diarization frontend drops in.

use crate::ogac::SampleFormat;

pub struct CaptureFrame {
    pub timestamp_ns: i64,
    pub format: SampleFormat,
    pub channels: u16,
    pub sample_rate: u32,
    pub interleaved: Vec<u8>,
}

/// Downmix an interleaved frame to mono `f32` in [-1.0, 1.0] (per-sample channel
/// average — the placeholder beamformer).
fn downmix_mono(frame: &CaptureFrame) -> Vec<f32> {
    let ch = frame.channels.max(1) as usize;
    match frame.format {
        SampleFormat::Pcm16 => {
            let total = frame.interleaved.len() / 2;
            let n = total / ch;
            let mut out = Vec::with_capacity(n);
            for f in 0..n {
                let mut acc = 0.0f32;
                for c in 0..ch {
                    let i = (f * ch + c) * 2;
                    let s = i16::from_le_bytes([frame.interleaved[i], frame.interleaved[i + 1]]);
                    acc += s as f32 / 32768.0;
                }
                out.push(acc / ch as f32);
            }
            out
        }
        SampleFormat::F32 => {
            let total = frame.interleaved.len() / 4;
            let n = total / ch;
            let mut out = Vec::with_capacity(n);
            for f in 0..n {
                let mut acc = 0.0f32;
                for c in 0..ch {
                    let i = (f * ch + c) * 4;
                    let s = f32::from_le_bytes([
                        frame.interleaved[i],
                        frame.interleaved[i + 1],
                        frame.interleaved[i + 2],
                        frame.interleaved[i + 3],
                    ]);
                    acc += s;
                }
                out.push(acc / ch as f32);
            }
            out
        }
    }
}

/// Naive per-frame linear resample. Adequate for Stage-1 pipeline validation;
/// a real implementation would carry fractional phase across frames.
fn resample_linear(input: &[f32], src: u32, dst: u32) -> Vec<f32> {
    if input.is_empty() || src == 0 || src == dst {
        return input.to_vec();
    }
    let ratio = dst as f64 / src as f64;
    let out_len = ((input.len() as f64) * ratio).round() as usize;
    let mut out = Vec::with_capacity(out_len);
    for i in 0..out_len {
        let pos = i as f64 / ratio;
        let i0 = pos.floor() as usize;
        let frac = (pos - i0 as f64) as f32;
        let a = input[i0.min(input.len() - 1)];
        let b = input[(i0 + 1).min(input.len() - 1)];
        out.push(a + (b - a) * frac);
    }
    out
}

fn encode_pcm16(samples: &[f32]) -> Vec<u8> {
    let mut out = Vec::with_capacity(samples.len() * 2);
    for &s in samples {
        let v = (s.clamp(-1.0, 1.0) * 32767.0).round() as i16;
        out.extend_from_slice(&v.to_le_bytes());
    }
    out
}

/// Beamform-to-mono + resample + PCM16-LE encode — the bytes delivered to a
/// mono subscriber (e.g. the captioner feeding Whisper at 16 kHz).
pub fn to_mono_pcm16(frame: &CaptureFrame, target_rate: u32) -> Vec<u8> {
    let mono = downmix_mono(frame);
    let resampled = resample_linear(&mono, frame.sample_rate, target_rate);
    encode_pcm16(&resampled)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pcm16_frame(channels: u16, sample_rate: u32, interleaved: Vec<u8>) -> CaptureFrame {
        CaptureFrame { timestamp_ns: 0, format: SampleFormat::Pcm16, channels, sample_rate, interleaved }
    }

    #[test]
    fn stereo_downmix_averages_channels() {
        // One stereo frame: L = +16384 (0.5), R = -16384 (-0.5) -> mono 0.0.
        let mut bytes = Vec::new();
        bytes.extend_from_slice(&16384i16.to_le_bytes());
        bytes.extend_from_slice(&(-16384i16).to_le_bytes());
        let frame = pcm16_frame(2, 16000, bytes);
        let mono = downmix_mono(&frame);
        assert_eq!(mono.len(), 1);
        assert!(mono[0].abs() < 1e-3);
    }

    #[test]
    fn same_rate_is_passthrough_length() {
        // 4 mono samples at 16k -> request 16k: unchanged count, 2 bytes each.
        let mut bytes = Vec::new();
        for s in [1000i16, -1000, 2000, -2000] {
            bytes.extend_from_slice(&s.to_le_bytes());
        }
        let frame = pcm16_frame(1, 16000, bytes);
        let out = to_mono_pcm16(&frame, 16000);
        assert_eq!(out.len(), 4 * 2);
    }

    #[test]
    fn downsample_halves_sample_count() {
        // 8 mono samples at 32k -> 16k should yield ~4 samples.
        let mut bytes = Vec::new();
        for i in 0..8i16 {
            bytes.extend_from_slice(&(i * 100).to_le_bytes());
        }
        let frame = pcm16_frame(1, 32000, bytes);
        let out = to_mono_pcm16(&frame, 16000);
        assert_eq!(out.len() / 2, 4);
    }
}
