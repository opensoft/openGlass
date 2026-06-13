// Wire format for the recorded-capture stream: host feeder -> og.audiod's
// recorded-capture backend. This is a device-internal test seam, distinct from
// the companion protocol (which is client-facing). Multichannel by design — the
// whole reason T0.5 exists is to feed N-channel array audio to the beamforming/
// diarization frontends, which Cuttlefish's built-in mono mic cannot.
//
// Stream = [12-byte header] then repeated [frame].
//   header: "OGAC"(4) | version u8 | format u8 (0=pcm16le,1=f32le)
//           | channels u16 BE | sampleRate u32 BE
//   frame : length u32 BE (of the rest) | timestampNs u64 BE | interleaved bytes

export const MAGIC = new Uint8Array([0x4f, 0x47, 0x41, 0x43]); // "OGAC"
export const VERSION = 1;
export const FMT_PCM16 = 0;
export const FMT_F32 = 1;

export interface StreamInfo {
  format: 'pcm16' | 'float32';
  channels: number;
  sampleRate: number;
}

export function encodeHeader(info: StreamInfo): Uint8Array {
  const buf = new Uint8Array(12);
  buf.set(MAGIC, 0);
  buf[4] = VERSION;
  buf[5] = info.format === 'pcm16' ? FMT_PCM16 : FMT_F32;
  const dv = new DataView(buf.buffer);
  dv.setUint16(6, info.channels, false);
  dv.setUint32(8, info.sampleRate, false);
  return buf;
}

export function decodeHeader(buf: Uint8Array): StreamInfo {
  if (buf.length < 12 || buf[0] !== 0x4f || buf[1] !== 0x47 || buf[2] !== 0x41 || buf[3] !== 0x43) {
    throw new Error('bad capture-stream header (magic mismatch)');
  }
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  return {
    format: buf[5] === FMT_F32 ? 'float32' : 'pcm16',
    channels: dv.getUint16(6, false),
    sampleRate: dv.getUint32(8, false),
  };
}

export function encodeFrame(timestampNs: bigint, interleaved: Uint8Array): Uint8Array {
  const len = 8 + interleaved.length;
  const out = new Uint8Array(4 + len);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, len, false);
  dv.setBigUint64(4, timestampNs, false);
  out.set(interleaved, 12);
  return out;
}

export interface CaptureFrame { timestampNs: bigint; interleaved: Uint8Array; }

/** Reassembles header + frames from a byte stream (any chunking). */
export class CaptureReader {
  private buf = new Uint8Array(0);
  header?: StreamInfo;

  push(chunk: Uint8Array): CaptureFrame[] {
    const merged = new Uint8Array(this.buf.length + chunk.length);
    merged.set(this.buf, 0); merged.set(chunk, this.buf.length);
    this.buf = merged;

    if (!this.header) {
      if (this.buf.length < 12) return [];
      this.header = decodeHeader(this.buf.subarray(0, 12));
      this.buf = this.buf.slice(12);
    }

    const frames: CaptureFrame[] = [];
    while (this.buf.length >= 4) {
      const len = new DataView(this.buf.buffer, this.buf.byteOffset, 4).getUint32(0, false);
      if (this.buf.length < 4 + len) break;
      const ts = new DataView(this.buf.buffer, this.buf.byteOffset + 4, 8).getBigUint64(0, false);
      frames.push({ timestampNs: ts, interleaved: this.buf.slice(12, 4 + len) });
      this.buf = this.buf.slice(4 + len);
    }
    return frames;
  }
}
