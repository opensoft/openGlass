import { CaptureSink } from '../sink.js';
import { StreamInfo } from '../captureStream.js';

/** Collects frames in memory for tests. */
export class MemorySink implements CaptureSink {
  info?: StreamInfo;
  frames: { timestampNs: bigint; interleaved: Uint8Array }[] = [];
  open(info: StreamInfo) { this.info = info; return Promise.resolve(); }
  writeFrame(timestampNs: bigint, interleaved: Uint8Array) {
    this.frames.push({ timestampNs, interleaved });
    return Promise.resolve();
  }
  close() { return Promise.resolve(); }
}
