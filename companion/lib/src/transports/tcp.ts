// TCP loopback transport — the Stage 1 transport (no radios).
// Device listens on 127.0.0.1:7878; the companion connects over loopback.
// See device-api/protocol/SPEC.md section 6.

import * as net from 'node:net';
import type { Transport } from '../transport.js';

export const DEFAULT_PORT = 7878;

function wrap(sock: net.Socket): Transport {
  let dataCb: ((b: Uint8Array) => void) | undefined;
  let closeCb: ((reason?: string) => void) | undefined;
  sock.on('data', (d: Buffer) => dataCb?.(new Uint8Array(d)));
  sock.on('close', () => closeCb?.());
  sock.on('error', (e) => closeCb?.(e.message));
  return {
    connect: () => Promise.resolve(),
    send: (bytes) =>
      new Promise<void>((res, rej) => sock.write(bytes, (e) => (e ? rej(e) : res()))),
    onData: (cb) => { dataCb = cb; },
    onClose: (cb) => { closeCb = cb; },
    close: () => new Promise<void>((res) => sock.end(() => res())),
  };
}

/** Client side: connect to a listening device. */
export class TcpClientTransport implements Transport {
  private sock?: net.Socket;
  private dataCb?: (b: Uint8Array) => void;
  private closeCb?: (reason?: string) => void;

  constructor(private host = '127.0.0.1', private port = DEFAULT_PORT) {}

  connect(): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      this.sock = net.connect(this.port, this.host, () => resolve());
      this.sock.on('data', (d: Buffer) => this.dataCb?.(new Uint8Array(d)));
      this.sock.on('close', () => this.closeCb?.());
      this.sock.on('error', (e) => { this.closeCb?.(e.message); reject(e); });
    });
  }
  send(bytes: Uint8Array): Promise<void> {
    return new Promise<void>((res, rej) =>
      this.sock!.write(bytes, (e) => (e ? rej(e) : res())));
  }
  onData(cb: (b: Uint8Array) => void) { this.dataCb = cb; }
  onClose(cb: (reason?: string) => void) { this.closeCb = cb; }
  close(): Promise<void> {
    return new Promise<void>((res) => (this.sock ? this.sock.end(() => res()) : res()));
  }
}

/** Device side: accept connections, handing each one back as a Transport. */
export class TcpServer {
  private server?: net.Server;
  listen(onConnection: (t: Transport) => void, port = DEFAULT_PORT, host = '127.0.0.1'): Promise<void> {
    return new Promise<void>((resolve) => {
      this.server = net.createServer((sock) => onConnection(wrap(sock)));
      this.server.listen(port, host, () => resolve());
    });
  }
  close(): Promise<void> {
    return new Promise<void>((res) => (this.server ? this.server.close(() => res()) : res()));
  }
}
