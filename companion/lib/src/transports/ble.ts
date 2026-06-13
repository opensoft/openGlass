// BLE transport — Stage 2 placeholder.
//
// The whole point of the transport abstraction (T0.4) is that this class can be
// filled in later without touching framing, session, or client code. A real
// implementation wraps a GATT service: a control characteristic carrying the
// JSON message stream (fragmented to the negotiated MTU) and a notify
// characteristic for events/audio frames — identical frame bytes to TCP.
//
// Reassembly is already handled by FrameReader, so BLE only needs to be a byte
// pipe: write fragments out, surface notifications as onData chunks.

import type { Transport } from '../transport.js';

export class BleTransport implements Transport {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  constructor(_opts: { deviceId?: string; serviceUuid?: string } = {}) {}

  connect(): Promise<void> {
    return Promise.reject(
      new Error(
        'BleTransport is a Stage 2 placeholder. Use TcpClientTransport for Stage 1 (see docs/MVP-PLAN.md).',
      ),
    );
  }
  send(_bytes: Uint8Array): Promise<void> { return this.notImplemented(); }
  onData(_cb: (b: Uint8Array) => void): void { /* wire to GATT notify in Stage 2 */ }
  onClose(_cb: (reason?: string) => void): void { /* wire to GATT disconnect in Stage 2 */ }
  close(): Promise<void> { return Promise.resolve(); }

  private notImplemented(): Promise<never> {
    return Promise.reject(new Error('BleTransport: not implemented (Stage 2).'));
  }
}
