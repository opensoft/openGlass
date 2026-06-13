// The transport abstraction — a byte pipe. This is the seam that makes the
// companion protocol transport-agnostic: TCP loopback in Stage 1, BLE in
// Stage 2, or anything else (a test double, a WebSocket bridge). Framing and
// session logic live above this and never change when the transport does.

export interface Transport {
  /** Establish the connection. */
  connect(): Promise<void>;
  /** Send raw bytes. The framing layer produces these. */
  send(bytes: Uint8Array): Promise<void>;
  /** Register the receiver for inbound raw bytes (any chunking). */
  onData(cb: (bytes: Uint8Array) => void): void;
  /** Register a close/disconnect handler. */
  onClose(cb: (reason?: string) => void): void;
  /** Tear down. */
  close(): Promise<void>;
}
