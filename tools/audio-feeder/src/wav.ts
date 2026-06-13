// Minimal multichannel WAV parser. Supports PCM16-LE and float32-LE — enough to
// feed recorded array audio into the pipeline. Not a general WAV library.

export type SampleFormat = 'pcm16' | 'float32';

export interface WavData {
  sampleRate: number;
  channels: number;
  format: SampleFormat;
  bytesPerSample: number;     // per single-channel sample
  interleaved: Uint8Array;    // raw interleaved sample bytes (the 'data' chunk)
}

export function parseWav(buf: Uint8Array): WavData {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const ascii = (o: number, n: number) =>
    String.fromCharCode(...Array.from(buf.subarray(o, o + n)));

  if (ascii(0, 4) !== 'RIFF' || ascii(8, 4) !== 'WAVE') {
    throw new Error('not a RIFF/WAVE file');
  }

  let off = 12;
  let fmt: { audioFormat: number; channels: number; sampleRate: number; bits: number } | undefined;
  let dataOff = -1;
  let dataLen = 0;

  while (off + 8 <= buf.length) {
    const id = ascii(off, 4);
    const size = dv.getUint32(off + 4, true);
    const body = off + 8;
    if (id === 'fmt ') {
      fmt = {
        audioFormat: dv.getUint16(body, true),
        channels: dv.getUint16(body + 2, true),
        sampleRate: dv.getUint32(body + 4, true),
        bits: dv.getUint16(body + 14, true),
      };
    } else if (id === 'data') {
      dataOff = body;
      dataLen = size;
    }
    off = body + size + (size % 2); // chunks are padded to even length
  }

  if (!fmt) throw new Error('missing fmt chunk');
  if (dataOff < 0) throw new Error('missing data chunk');

  let format: SampleFormat;
  let bytesPerSample: number;
  if (fmt.audioFormat === 1 && fmt.bits === 16) { format = 'pcm16'; bytesPerSample = 2; }
  else if (fmt.audioFormat === 3 && fmt.bits === 32) { format = 'float32'; bytesPerSample = 4; }
  else throw new Error(`unsupported WAV (audioFormat=${fmt.audioFormat}, bits=${fmt.bits}); need PCM16 or float32`);

  return {
    sampleRate: fmt.sampleRate,
    channels: fmt.channels,
    format,
    bytesPerSample,
    interleaved: buf.slice(dataOff, dataOff + dataLen),
  };
}

/** Build a canonical PCM16 WAV (used by tests; also handy for fixtures). */
export function buildPcm16Wav(sampleRate: number, channels: number, interleaved: Int16Array): Uint8Array {
  const dataBytes = interleaved.length * 2;
  const buf = new Uint8Array(44 + dataBytes);
  const dv = new DataView(buf.buffer);
  const wr = (o: number, s: string) => { for (let i = 0; i < s.length; i++) buf[o + i] = s.charCodeAt(i); };
  wr(0, 'RIFF'); dv.setUint32(4, 36 + dataBytes, true); wr(8, 'WAVE');
  wr(12, 'fmt '); dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true);                 // PCM
  dv.setUint16(22, channels, true);
  dv.setUint32(24, sampleRate, true);
  dv.setUint32(28, sampleRate * channels * 2, true); // byte rate
  dv.setUint16(32, channels * 2, true);      // block align
  dv.setUint16(34, 16, true);                // bits
  wr(36, 'data'); dv.setUint32(40, dataBytes, true);
  for (let i = 0; i < interleaved.length; i++) dv.setInt16(44 + i * 2, interleaved[i], true);
  return buf;
}
