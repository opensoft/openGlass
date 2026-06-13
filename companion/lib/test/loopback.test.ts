import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockDevice } from '../src/testing/mockDevice.js';
import { DeviceClient } from '../src/client.js';
import { TcpClientTransport } from '../src/transports/tcp.js';

// Each test uses a distinct port to avoid collisions on shared CI hosts.
async function withDevice(port: number, fn: (client: DeviceClient, device: MockDevice) => Promise<void>) {
  const device = new MockDevice();
  await device.start(port);
  const client = new DeviceClient(new TcpClientTransport('127.0.0.1', port));
  try {
    await fn(client, device);
  } finally {
    await client.close();
    await device.close();
  }
}

test('handshake exchanges capabilities', async () => {
  await withDevice(7901, async (client) => {
    const caps = await client.connect();
    assert.equal(caps.boardName, 'mock');
    assert.equal(caps.displayCount, 1);
    assert.equal(caps.displayDepthCapable, false);
  });
});

test('submitBlock returns an id and reaches the device', async () => {
  await withDevice(7902, async (client, device) => {
    await client.connect();
    const id = await client.submitBlock({ sourceId: 'spk1', glyph: '▲', text: 'hello captions' });
    assert.ok(id > 0);
    assert.equal(device.submitted.length, 1);
    assert.equal((device.submitted[0] as { text: string }).text, 'hello captions');
  });
});

test('events flow device -> client', async () => {
  await withDevice(7903, async (client, device) => {
    await client.connect();
    const got = new Promise<string>((resolve) => client.onEvent((e) => resolve(e.type)));
    await client.registerEvents();
    await device.emitNameCall();
    assert.equal(await got, 'NAME_CALL');
  });
});

test('audio frames flow device -> client', async () => {
  await withDevice(7904, async (client, device) => {
    await client.connect();
    const got = new Promise<number>((resolve) =>
      client.subscribeAudio((_ts, pcm) => resolve(pcm.length)));
    await device.pushAudio(new Uint8Array([0, 0, 1, 0]));
    assert.equal(await got, 4);
  });
});

test('local-only mode reflects enforced state', async () => {
  await withDevice(7905, async (client) => {
    await client.connect();
    const on = await client.setLocalOnly(true);
    assert.equal(on.localOnlyActive, true);
    const state = await client.getPrivacyState();
    assert.equal(state.localOnlyActive, true);
  });
});
