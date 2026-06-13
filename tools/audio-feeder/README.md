# audio-feeder (MVP task T0.5)

Feeds a **multichannel** WAV into `og.audiod` as a virtual capture source, so the
audio pipeline (beamforming frontend, diarization, ASR) can be exercised with
realistic array audio in the emulator — without hardware.

Why multichannel matters: Cuttlefish's built-in virtual mic is mono/stereo, but
the whole point of this harness is to drive an **N-channel array** recording at
the pipeline so direction-of-arrival and beamforming *logic* can be validated in
Stage 1. (Real array *performance* still waits for hardware — see MVP-PLAN §6.)

## Two halves

- **Host feeder (this directory, runnable now):** parses the WAV, slices it into
  20ms frames, timestamps them, and streams them over TCP to the device backend.
  Fully unit-tested with no emulator.
- **Device backend (stub, lights up after T0.2):** `og.audiod`'s recorded-capture
  backend listens for the stream and presents it to the audio pipeline as if it
  were the mic array. See `services/og.audiod/README.md` and the board hook
  `ro.openglass.audio.capture`.

So the feeder works today against the in-memory sink (tests); end-to-end into a
running system needs the built emulator image (T0.2).

## Run

```bash
cd tools/audio-feeder
npm install
npm test                       # WAV parse + framing + multichannel feed (no emulator)

# Against a running emulator (after T0.2), with og.audiod's backend port forwarded:
#   adb forward tcp:7800 tcp:7800
./feed.sh path/to/array8ch.wav            # real-time, looping off
./feed.sh path/to/array8ch.wav --fast     # flush as fast as possible
./feed.sh path/to/array8ch.wav --loop     # continuous
```

## Wire format

Device-internal capture stream (distinct from the client-facing companion
protocol): `"OGAC"` header (version, format, channels, sampleRate) then
length-prefixed frames of `[u64 timestampNs][interleaved PCM]`. Defined in
`src/captureStream.ts`; default port 7800.

Supports PCM16-LE and float32-LE WAV.
