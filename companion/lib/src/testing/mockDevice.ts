// A mock openGlass device that speaks the companion protocol over TCP loopback.
// Used by tests and the loopback demo, and serves as a behavioral reference for
// the real og.deviced companion endpoint. Implements just enough to exercise the
// transport/session/client stack end to end.

import { TcpServer, DEFAULT_PORT } from '../transports/tcp.js';
import { DeviceSession } from '../session.js';
import { Capabilities, Req } from '../messages.js';

export const MOCK_CAPS: Capabilities = {
  apiVersion: '1.0.0-draft',
  boardName: 'mock',
  displayCount: 1,
  displayWidthPx: 640,
  displayHeightPx: 480,
  displayDepthCapable: false,
  micChannels: 1,
  speaker: true,
  camera: true,
  cellular: false,
  alwaysOnDsp: false,
  bluetooth: true,
  wifi: true,
};

export class MockDevice {
  private server = new TcpServer();
  private session?: DeviceSession;
  private blockId = 0;
  private localOnly = false;
  /** Captures blocks submitted by the client, for test assertions. */
  public readonly submitted: unknown[] = [];

  async start(port = DEFAULT_PORT): Promise<void> {
    await this.server.listen((transport) => {
      this.session = new DeviceSession(transport, {
        deviceName: 'mock-device/0.1',
        apiVersion: MOCK_CAPS.apiVersion,
        capabilities: MOCK_CAPS,
        onRequest: (req) => this.handle(req),
      });
    }, port);
  }

  private async handle(req: Req): Promise<Record<string, unknown>> {
    switch (`${req.cap}.${req.op}`) {
      case 'display.submitBlock':
        this.submitted.push(req.block);
        return { blockId: ++this.blockId };
      case 'display.clearAll':
        return {};
      case 'audio.subscribe':
        return { sessionId: 1 };
      case 'audio.speak':
        return {};
      case 'events.register':
        return {};
      case 'power.getMode':
        return { mode: 'ACTIVE' };
      case 'connectivity.getActiveLink':
        return { link: 'WIFI' };
      case 'privacy.getState':
        return { state: { localOnlyActive: this.localOnly, sinceEpochMs: Date.now() } };
      case 'privacy.setLocalOnly':
        // Mock "enforcement": just reflect the request. Real device reads SELinux state.
        this.localOnly = req.enabled === true;
        return { state: { localOnlyActive: this.localOnly, sinceEpochMs: Date.now() } };
      default:
        throw new Error(`unsupported op ${req.cap}.${req.op}`);
    }
  }

  /** Push a synthetic event (e.g. a name-call) to the connected client. */
  emitNameCall(): Promise<void> {
    return this.session!.emit('events', {
      event: { type: 'NAME_CALL', timestampNs: Date.now() * 1e6, confidence: 0.92, directionDeg: -1 },
    });
  }

  /** Stream a synthetic audio frame to the client. */
  pushAudio(pcm: Uint8Array): Promise<void> {
    return this.session!.sendAudio(BigInt(Date.now()) * 1_000_000n, pcm);
  }

  close() { return this.server.close(); }
}
