// Sends the capture stream to og.audiod's recorded-capture backend over TCP.
// Stage 1: backend listens inside Cuttlefish; forwarded to the host (adb / cvd
// port forward). Default port 7800 (distinct from companion protocol 7878).

import * as net from 'node:net';
import { CaptureSink } from '../sink.js';
import { StreamInfo, encodeHeader, encodeFrame } from '../captureStream.js';

export const DEFAULT_CAPTURE_PORT = 7800;

export class TcpSink implements CaptureSink {
  private sock?: net.Socket;
  constructor(private host = '127.0.0.1', private port = DEFAULT_CAPTURE_PORT) {}

  open(info: StreamInfo): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.sock = net.connect(this.port, this.host, () => {
        this.sock!.write(encodeHeader(info), (e) => (e ? reject(e) : resolve()));
      });
      this.sock.on('error', reject);
    });
  }
  writeFrame(timestampNs: bigint, interleaved: Uint8Array): Promise<void> {
    return new Promise<void>((res, rej) =>
      this.sock!.write(encodeFrame(timestampNs, interleaved), (e) => (e ? rej(e) : res())));
  }
  close(): Promise<void> {
    return new Promise<void>((res) => (this.sock ? this.sock.end(() => res()) : res()));
  }
}
