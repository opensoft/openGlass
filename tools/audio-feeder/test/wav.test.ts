import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseWav, buildPcm16Wav } from '../src/wav.js';

test('round-trips a 4-channel PCM16 WAV', () => {
  // 4 channels, 2 sample-ticks: ch values 1..4 then 5..8.
  const interleaved = Int16Array.from([1, 2, 3, 4, 5, 6, 7, 8]);
  const wav = parseWav(buildPcm16Wav(16000, 4, interleaved));
  assert.equal(wav.channels, 4);
  assert.equal(wav.sampleRate, 16000);
  assert.equal(wav.format, 'pcm16');
  assert.equal(wav.bytesPerSample, 2);
  assert.equal(wav.interleaved.length, 16); // 8 samples * 2 bytes
});

test('rejects a non-WAV buffer', () => {
  assert.throws(() => parseWav(new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7])));
});
