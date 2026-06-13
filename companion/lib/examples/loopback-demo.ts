// End-to-end demo with no hardware: starts a mock device on TCP loopback,
// connects a client, runs the handshake, pushes a caption, and receives an
// event. Run with: npm run demo

import { MockDevice } from '../src/testing/mockDevice.js';
import { DeviceClient } from '../src/client.js';
import { TcpClientTransport } from '../src/transports/tcp.js';
import { DEFAULT_PORT } from '../src/transports/tcp.js';

async function main() {
  const device = new MockDevice();
  await device.start(DEFAULT_PORT);
  console.log(`mock device listening on 127.0.0.1:${DEFAULT_PORT}`);

  const client = new DeviceClient(new TcpClientTransport());
  const caps = await client.connect('loopback-demo/0.1');
  console.log('connected. capabilities:', caps);

  client.onEvent((e) => console.log('event:', e));
  await client.registerEvents();

  const id = await client.submitBlock({ sourceId: 'spk1', glyph: '▲', text: 'hello captions' });
  console.log('submitted caption block, id =', id);

  await device.emitNameCall();
  await new Promise((r) => setTimeout(r, 100)); // let the event arrive

  await client.close();
  await device.close();
  console.log('done.');
}

main().catch((e) => { console.error(e); process.exit(1); });
