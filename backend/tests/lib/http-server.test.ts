import { once } from 'node:events';
import { createServer, type RequestListener, type Server } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { closeServer, keepConnectionsOpen } from '../../src/lib/http-server.js';

let server: Server;

afterEach(() => {
  server.closeAllConnections();
  server.close();
});

async function start(listener: RequestListener): Promise<void> {
  server = createServer(listener);
  keepConnectionsOpen(server);
  await once(server.listen(0, '127.0.0.1'), 'listening');
}

/** Returns the raw response. Uses a bare socket, because an HTTP client may close the connection by itself. */
async function send(): Promise<string> {
  const socket = connect((server.address() as AddressInfo).port, '127.0.0.1');
  socket.write('GET / HTTP/1.1\r\nHost: localhost\r\n\r\n');
  const [response] = (await once(socket, 'data')) as [Buffer];
  return response.toString();
}

describe('keepConnectionsOpen', () => {
  it('keeps an unused connection for 2 minutes, so that a proxy does not send a request to a closing one', async () => {
    await start((_request, response) => response.end());

    expect(await send()).toContain('Keep-Alive: timeout=120\r\n');
    expect(server.headersTimeout).toBeGreaterThan(server.keepAliveTimeout);
  });
});

describe('closeServer', () => {
  it('does not wait for an unused connection', async () => {
    await start((_request, response) => response.end());
    await send();

    await closeServer(server);
  });

  it('answers the running request and then does not wait for its connection', async () => {
    let answer = (): void => undefined;
    await start((_request, response) => (answer = () => response.end()));
    const running = send();
    await once(server, 'request');

    const closed = closeServer(server);
    answer();

    expect(await running).toContain('HTTP/1.1 200 OK\r\n');
    await closed;
  });

  it('gives up on a connection that never sent a request', async () => {
    await start((_request, response) => response.end());
    connect((server.address() as AddressInfo).port, '127.0.0.1');
    await once(server, 'connection');

    await closeServer(server, 50);
  });
});
