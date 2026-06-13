// High-level, typed companion client. Wraps ClientSession with one method per
// Device API capability so application code never touches the wire format.
// This is the surface a maker forks for their own phone app.

import { Transport } from './transport.js';
import { ClientSession } from './session.js';
import {
  Capabilities, CaptionBlock, DeviceEvent, Evt, PowerMode, LinkType, PrivacyState,
} from './messages.js';

export class DeviceClient {
  private session: ClientSession;
  capabilities?: Capabilities;

  constructor(transport: Transport) {
    this.session = new ClientSession(transport);
  }

  /** Connect + handshake. Returns the device capabilities. */
  async connect(clientName?: string): Promise<Capabilities> {
    this.capabilities = await this.session.open(clientName);
    return this.capabilities;
  }
  close() { return this.session.close(); }

  // --- display (compositor contract) ---
  async submitBlock(block: CaptionBlock): Promise<number> {
    const r = await this.session.request('display', 'submitBlock', { block });
    return r.blockId as number;
  }
  clearBlock(blockId: number) { return this.session.request('display', 'clearBlock', { blockId }); }
  clearSource(sourceId: string) { return this.session.request('display', 'clearSource', { sourceId }); }
  clearAll() { return this.session.request('display', 'clearAll'); }

  // --- audio ---
  /** Subscribe to processed-mono audio (raw array is on-device only). */
  async subscribeAudio(onPcm: (timestampNs: bigint, pcm: Uint8Array) => void, sampleRate = 16000) {
    this.session.onAudio(onPcm);
    const r = await this.session.request('audio', 'subscribe', { sampleRate, channels: 1 });
    return r.sessionId as number;
  }
  unsubscribeAudio(sessionId: number) { return this.session.request('audio', 'unsubscribe', { sessionId }); }
  speak(text: string) { return this.session.request('audio', 'speak', { text }); }

  // --- events ---
  onEvent(cb: (e: DeviceEvent) => void) {
    this.session.onEvent((evt: Evt) => cb(evt.event as DeviceEvent));
  }
  registerEvents() { return this.session.request('events', 'register'); }
  enableDetector(type: DeviceEvent['type'], enabled: boolean) {
    return this.session.request('events', 'enableDetector', { type, enabled });
  }

  // --- power / connectivity ---
  async getPowerMode(): Promise<PowerMode> {
    return (await this.session.request('power', 'getMode')).mode as PowerMode;
  }
  async getActiveLink(): Promise<LinkType> {
    return (await this.session.request('connectivity', 'getActiveLink')).link as LinkType;
  }
  requestCloud(wanted: boolean) { return this.session.request('connectivity', 'requestCloud', { wanted }); }

  // --- privacy (local-only mode) ---
  async getPrivacyState(): Promise<PrivacyState> {
    return (await this.session.request('privacy', 'getState')).state as PrivacyState;
  }
  /** Returns the ENFORCED state (authoritative over the request). */
  async setLocalOnly(enabled: boolean): Promise<PrivacyState> {
    return (await this.session.request('privacy', 'setLocalOnly', { enabled })).state as PrivacyState;
  }
}
