import { StreamInfo } from './captureStream.js';

/** Where the feeder sends frames. TcpSink hits og.audiod; MemorySink is for tests. */
export interface CaptureSink {
  open(info: StreamInfo): Promise<void>;
  writeFrame(timestampNs: bigint, interleaved: Uint8Array): Promise<void>;
  close(): Promise<void>;
}
