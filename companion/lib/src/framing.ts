// Wire framing for the openGlass companion protocol.
// See device-api/protocol/SPEC.md section 2.
//
// Frame = [4-byte BE length L][L bytes body]; body[0] = tag, body[1..] = payload.
// Tags: 0x00 JSON (UTF-8), 0x01 AUDIO (8-byte BE ns timestamp + PCM16-LE).
//
// This layer is shared by every transport — TCP and BLE both deliver a byte
// stream / fragments, and FrameReader reassembles complete frames from either.

export const TAG_JSON = 0x00;
export const TAG_AUDIO = 0x01;

export interface Frame {
  tag: number;
  payload: Uint8Array;
}

function u32be(value: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, value, false);
  return b;
}

/** Encode a tagged frame. */
export function encodeFrame(tag: number, payload: Uint8Array): Uint8Array {
  const len = payload.length + 1; // +1 for the tag byte
  const out = new Uint8Array(4 + len);
  out.set(u32be(len), 0);
  out[4] = tag;
  out.set(payload, 5);
  return out;
}

export function encodeJson(message: unknown): Uint8Array {
  return encodeFrame(TAG_JSON, new TextEncoder().encode(JSON.stringify(message)));
}

export function encodeAudio(timestampNs: bigint, pcm: Uint8Array): Uint8Array {
  const payload = new Uint8Array(8 + pcm.length);
  new DataView(payload.buffer).setBigUint64(0, timestampNs, false);
  payload.set(pcm, 8);
  return encodeFrame(TAG_AUDIO, payload);
}

export function decodeAudio(payload: Uint8Array): { timestampNs: bigint; pcm: Uint8Array } {
  const ts = new DataView(payload.buffer, payload.byteOffset, 8).getBigUint64(0, false);
  return { timestampNs: ts, pcm: payload.slice(8) };
}

/**
 * Stateful reassembler. Feed it raw bytes from a transport (any size chunks,
 * split or coalesced); it returns whatever complete frames are now available.
 */
export class FrameReader {
  private buf = new Uint8Array(0);

  push(chunk: Uint8Array): Frame[] {
    const merged = new Uint8Array(this.buf.length + chunk.length);
    merged.set(this.buf, 0);
    merged.set(chunk, this.buf.length);
    this.buf = merged;

    const frames: Frame[] = [];
    while (this.buf.length >= 4) {
      const len = new DataView(this.buf.buffer, this.buf.byteOffset, 4).getUint32(0, false);
      if (this.buf.length < 4 + len) break; // wait for the rest
      const body = this.buf.subarray(4, 4 + len);
      frames.push({ tag: body[0], payload: body.slice(1) }); // slice = copy, detaches from buf
      this.buf = this.buf.slice(4 + len);
    }
    return frames;
  }
}
