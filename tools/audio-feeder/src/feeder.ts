// Core: slice a parsed WAV into fixed-duration frames, timestamp them, and push
// them to a CaptureSink — optionally paced in real time to mimic a live mic.

import { WavData } from './wav.js';
import { CaptureSink } from './sink.js';

export interface FeedOptions {
  /** Frame duration in milliseconds (default 20, matching the capture budget). */
  frameMs?: number;
  /** Pace in real time (default true). false = flush as fast as possible (tests). */
  realtime?: boolean;
  /** Loop the file forever (default false). */
  loop?: boolean;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Returns the number of frames sent (one pass; Infinity semantics if loop). */
export async function feed(wav: WavData, sink: CaptureSink, opts: FeedOptions = {}): Promise<number> {
  const frameMs = opts.frameMs ?? 20;
  const realtime = opts.realtime ?? true;
  const frameBytesPerChannelSample = wav.bytesPerSample;
  const bytesPerSample = frameBytesPerChannelSample * wav.channels; // one interleaved sample tick
  const samplesPerFrame = Math.max(1, Math.round((wav.sampleRate * frameMs) / 1000));
  const frameBytes = samplesPerFrame * bytesPerSample;

  await sink.open({ format: wav.format, channels: wav.channels, sampleRate: wav.sampleRate });

  let sent = 0;
  do {
    for (let off = 0; off < wav.interleaved.length; off += frameBytes) {
      const slice = wav.interleaved.subarray(off, Math.min(off + frameBytes, wav.interleaved.length));
      const timestampNs = BigInt(Math.round((sent * frameMs) * 1e6));
      await sink.writeFrame(timestampNs, slice);
      sent++;
      if (realtime) await sleep(frameMs);
    }
  } while (opts.loop);

  return sent;
}
