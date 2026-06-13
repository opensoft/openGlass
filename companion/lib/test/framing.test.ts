import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeJson, encodeAudio, decodeAudio, FrameReader, TAG_JSON, TAG_AUDIO,
} from '../src/framing.js';

test('JSON frame round-trips through the reader', () => {
  const reader = new FrameReader();
  const frames = reader.push(encodeJson({ t: 'hello', proto: 1 }));
  assert.equal(frames.length, 1);
  assert.equal(frames[0].tag, TAG_JSON);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(frames[0].payload)), { t: 'hello', proto: 1 });
});

test('audio frame preserves timestamp and PCM', () => {
  const pcm = new Uint8Array([1, 2, 3, 4]);
  const reader = new FrameReader();
  const [frame] = reader.push(encodeAudio(123456789n, pcm));
  assert.equal(frame.tag, TAG_AUDIO);
  const { timestampNs, pcm: out } = decodeAudio(frame.payload);
  assert.equal(timestampNs, 123456789n);
  assert.deepEqual([...out], [1, 2, 3, 4]);
});

test('reassembles a frame split across two chunks', () => {
  const whole = encodeJson({ t: 'evt', cap: 'events' });
  const reader = new FrameReader();
  assert.equal(reader.push(whole.subarray(0, 3)).length, 0); // partial: nothing yet
  const frames = reader.push(whole.subarray(3));             // rest arrives
  assert.equal(frames.length, 1);
});

test('splits multiple frames coalesced in one chunk', () => {
  const a = encodeJson({ t: 'res', id: 1, ok: true });
  const b = encodeJson({ t: 'res', id: 2, ok: true });
  const merged = new Uint8Array(a.length + b.length);
  merged.set(a, 0); merged.set(b, a.length);
  const frames = new FrameReader().push(merged);
  assert.equal(frames.length, 2);
});
