#!/usr/bin/env node
// og-audio-feed <file.wav> [--host H] [--port P] [--frame-ms N] [--fast] [--loop]
// Feeds a multichannel WAV into og.audiod's recorded-capture backend.

import { readFileSync } from 'node:fs';
import { parseWav } from './wav.js';
import { feed } from './feeder.js';
import { TcpSink, DEFAULT_CAPTURE_PORT } from './sinks/tcp.js';

function arg(name: string, def?: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
}
function flag(name: string): boolean { return process.argv.includes(name); }

async function main() {
  const path = process.argv[2];
  if (!path || path.startsWith('--')) {
    console.error('usage: og-audio-feed <file.wav> [--host H] [--port P] [--frame-ms N] [--fast] [--loop]');
    process.exit(2);
  }
  const wav = parseWav(new Uint8Array(readFileSync(path)));
  console.error(`WAV: ${wav.channels}ch ${wav.sampleRate}Hz ${wav.format}, ${wav.interleaved.length} bytes`);

  const sink = new TcpSink(arg('--host', '127.0.0.1'), Number(arg('--port', String(DEFAULT_CAPTURE_PORT))));
  const n = await feed(wav, sink, {
    frameMs: Number(arg('--frame-ms', '20')),
    realtime: !flag('--fast'),
    loop: flag('--loop'),
  });
  await sink.close();
  console.error(`fed ${n} frames`);
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
