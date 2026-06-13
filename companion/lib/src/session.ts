// Session layer: handshake, request/response correlation, event + audio
// dispatch, sitting on top of any Transport via the framing layer.
//
// PeerSession holds the shared machinery; ClientSession and DeviceSession add
// the role-specific handshake. The same DeviceSession logic is what og.deviced
// will implement on-device (in C++/Rust) to serve the companion face — this TS
// version powers the reference app and the mock device used in tests.

import { Transport } from './transport.js';
import {
  FrameReader, TAG_JSON, TAG_AUDIO, encodeJson, encodeAudio, decodeAudio,
} from './framing.js';
import {
  Message, Hello, Req, Res, Evt, PROTO_VERSION, Capabilities,
} from './messages.js';

type AudioCb = (timestampNs: bigint, pcm: Uint8Array) => void;
type EvtCb = (evt: Evt) => void;

class PeerSession {
  protected reader = new FrameReader();
  protected proto = PROTO_VERSION;
  private audioCb?: AudioCb;
  private evtCb?: EvtCb;
  protected onJson: (m: Message) => void = () => {};

  constructor(protected transport: Transport) {
    transport.onData((bytes) => {
      for (const f of this.reader.push(bytes)) {
        if (f.tag === TAG_JSON) {
          this.onJson(JSON.parse(new TextDecoder().decode(f.payload)) as Message);
        } else if (f.tag === TAG_AUDIO) {
          const { timestampNs, pcm } = decodeAudio(f.payload);
          this.audioCb?.(timestampNs, pcm);
        }
      }
    });
  }

  protected sendJson(m: Message): Promise<void> { return this.transport.send(encodeJson(m)); }
  sendAudio(timestampNs: bigint, pcm: Uint8Array): Promise<void> {
    return this.transport.send(encodeAudio(timestampNs, pcm));
  }
  onAudio(cb: AudioCb) { this.audioCb = cb; }
  onEvent(cb: EvtCb) { this.evtCb = cb; }
  protected dispatchEvent(e: Evt) { this.evtCb?.(e); }
  close() { return this.transport.close(); }
}

/** Off-device client (phone/desktop). */
export class ClientSession extends PeerSession {
  private nextId = 1;
  private pending = new Map<number, { resolve: (r: Res) => void; reject: (e: Error) => void }>();
  capabilities?: Capabilities;
  apiVersion?: string;

  /** Connect, handshake, and return once the device's hello is received. */
  async open(clientName = 'reference-app/0.1'): Promise<Capabilities> {
    await this.transport.connect();
    const helloReceived = new Promise<Capabilities>((resolve, reject) => {
      this.onJson = (m) => {
        if (m.t === 'hello') {
          this.proto = Math.min(PROTO_VERSION, (m as Hello).proto);
          this.apiVersion = (m as Hello).apiVersion;
          this.capabilities = (m as Hello).capabilities;
          this.onJson = (mm) => this.handle(mm); // switch to steady-state handler
          if (this.capabilities) resolve(this.capabilities);
          else reject(new Error('device hello missing capabilities'));
        }
      };
    });
    await this.sendJson({ t: 'hello', proto: PROTO_VERSION, client: clientName });
    return helloReceived;
  }

  private handle(m: Message) {
    if (m.t === 'res') {
      const p = this.pending.get(m.id);
      if (p) { this.pending.delete(m.id); p.resolve(m as Res); }
    } else if (m.t === 'evt') {
      this.dispatchEvent(m as Evt);
    }
  }

  /** Issue a request and await its response. Rejects if the device returns ok:false. */
  request(cap: string, op: string, args: Record<string, unknown> = {}): Promise<Res> {
    const id = this.nextId++;
    const req: Req = { t: 'req', id, cap, op, ...args };
    return new Promise<Res>((resolve, reject) => {
      this.pending.set(id, {
        resolve: (r) => (r.ok ? resolve(r) : reject(new Error(`${cap}.${op}: ${r.msg ?? r.code ?? 'failed'}`))),
        reject,
      });
      this.sendJson(req).catch(reject);
    });
  }
}

/** On-device server side. The mock device and (eventually) og.deviced use this. */
export class DeviceSession extends PeerSession {
  constructor(
    transport: Transport,
    private opts: {
      deviceName: string;
      apiVersion: string;
      capabilities: Capabilities;
      onRequest: (req: Req) => Promise<Record<string, unknown>>; // resolved fields merged into res
    },
  ) {
    super(transport);
    this.onJson = (m) => this.handle(m);
  }

  private async handle(m: Message) {
    if (m.t === 'hello') {
      await this.sendJson({
        t: 'hello',
        proto: PROTO_VERSION,
        device: this.opts.deviceName,
        apiVersion: this.opts.apiVersion,
        capabilities: this.opts.capabilities,
      });
    } else if (m.t === 'req') {
      const req = m as Req;
      try {
        const fields = await this.opts.onRequest(req);
        await this.sendJson({ t: 'res', id: req.id, ok: true, ...fields });
      } catch (e) {
        await this.sendJson({ t: 'res', id: req.id, ok: false, msg: (e as Error).message });
      }
    }
  }

  /** Push an event to the connected client. */
  emit(cap: string, fields: Record<string, unknown>): Promise<void> {
    return this.sendJson({ t: 'evt', cap, ...fields });
  }
}
