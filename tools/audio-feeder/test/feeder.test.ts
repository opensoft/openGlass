import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWav, buildPcm16Wav } from '../src/wav.js';
import { feed } from '../src/feeder.js';
import { MemorySink } from '../src/sinks/memory.js';
import { CaptureReader } from '../src/captureStream.js';
import { encodeHeader, encodeFrame } from '../src/captureStream.js';

function makeWav(channels: number, sampleRate: number, ms: number) {
  const ticks = Math.round((sampleRate * ms) / 1000);
  const data = new Int16Array(ticks * channels);
  for (let i = 0; i < data.length; i++) data[i] = (i % 100) - 50;
  return parseWav(buildPcm16Wav(sampleRate, channels, data));
}

test('feeds 100ms of 8-channel audio as 20ms frames (fast mode)', async () => {
  const wav = makeWav(8, 16000, 100);
  const sink = new MemorySink();
  const frames = await feed(wav, sink, { frameMs: 20, realtime: false });

  assert.equal(frames, 5);                       // 100ms / 20ms
  assert.equal(sink.frames.length, 5);
  assert.equal(sink.info?.channels, 8);
  assert.equal(sink.info?.sampleRate, 16000);

  // Each 20ms frame = 320 ticks * 8 ch * 2 bytes = 5120 bytes.
  assert.equal(sink.frames[0].interleaved.length, 5120);
  // Timestamps advance by 20ms (in ns).
  assert.equal(sink.frames[1].timestampNs - sink.frames[0].timestampNs, 20_000_000n);
});

test('capture-stream wire format round-trips header + frames', () => {
  const reader = new CaptureReader();
  reader.push(encodeHeader({ format: 'pcm16', channels: 8, sampleRate: 16000 }));
  assert.equal(reader.header?.channels, 8);

  const pcm = new Uint8Array(5120).fill(7);
  const got = reader.push(encodeFrame(20_000_000n, pcm));
  assert.equal(got.length, 1);
  assert.equal(got[0].timestampNs, 20_000_000n);
  assert.equal(got[0].interleaved.length, 5120);
});

test('reassembles capture frames split across chunks', () => {
  const reader = new CaptureReader();
  const header = encodeHeader({ format: 'pcm16', channels: 2, sampleRate: 16000 });
  const frame = encodeFrame(0n, new Uint8Array(64).fill(1));
  const all = new Uint8Array(header.length + frame.length);
  all.set(header, 0); all.set(frame, header.length);
  // Deliver one byte at a time — worst-case fragmentation.
  let total = 0;
  for (let i = 0; i < all.length; i++) total += reader.push(all.subarray(i, i + 1)).length;
  assert.equal(total, 1);
});
