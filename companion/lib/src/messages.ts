// TypeScript mirrors of the companion protocol messages (SPEC.md sections 3–5)
// and the Device API data types (the AIDL parcelables/enums in device-api/aidl).
// Keep these in sync with both the SPEC and the AIDL.

export const PROTO_VERSION = 1;

export type Anchor = 'DISPLAY' | 'WORLD' | 'OFFSCREEN';

export interface Capabilities {
  apiVersion: string;
  boardName: string;
  displayCount: number;
  displayWidthPx: number;
  displayHeightPx: number;
  displayDepthCapable: boolean;
  micChannels: number;
  speaker: boolean;
  camera: boolean;
  cellular: boolean;
  alwaysOnDsp: boolean;
  bluetooth: boolean;
  wifi: boolean;
}

export interface Position { anchor: Anchor; x: number; y: number; }

export interface CaptionBlock {
  sourceId: string;
  glyph?: string;
  text: string;
  position?: Position;
  depth?: number;   // ignored on non-depth-capable displays
  style?: number;   // STYLE_* bitmask (see IDisplay.aidl)
  ttlMs?: number;
}

export type EventType =
  | 'NAME_CALL' | 'SOUND_EVENT' | 'WAKE_WORD'
  | 'TOUCH' | 'BUTTON' | 'GESTURE'
  | 'ON_FACE' | 'OFF_FACE';

export interface DeviceEvent {
  type: EventType;
  timestampNs: number;
  detail?: string;
  confidence?: number;
  directionDeg?: number;
}

export type PowerMode = 'ACTIVE' | 'AWARE' | 'STANDBY' | 'SHIP';
export type LinkType = 'NONE' | 'BLUETOOTH' | 'WIFI' | 'CELLULAR';
export interface PrivacyState { localOnlyActive: boolean; sinceEpochMs: number; }

// --- wire messages -------------------------------------------------------

export interface Hello {
  t: 'hello';
  proto: number;
  client?: string;
  device?: string;
  apiVersion?: string;
  capabilities?: Capabilities;
}
export interface Req { t: 'req'; id: number; cap: string; op: string; [k: string]: unknown; }
export interface Res { t: 'res'; id: number; ok: boolean; code?: number; msg?: string; [k: string]: unknown; }
export interface Evt { t: 'evt'; cap: string; [k: string]: unknown; }
export interface Bye { t: 'bye'; reason?: string; }

export type Message = Hello | Req | Res | Evt | Bye;
