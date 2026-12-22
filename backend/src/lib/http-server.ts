import type { Server } from 'node:http';

// Has to be longer than a proxy keeps an unused connection. Otherwise the proxy can send a request to a connection that
// is just closing, and the user gets a 502. Render keeps one for up to 75 seconds and recommends 120 seconds here:
// https://render.com/tutorials/when-deploys-go-wrong/runtime-errors
const KEEP_ALIVE_MS = 120_000;

export function keepConnectionsOpen(server: Server): void {
  server.keepAliveTimeout = KEEP_ALIVE_MS;
  server.headersTimeout = KEEP_ALIVE_MS + 5_000;
}

/**
 * Takes no new connections and resolves once the running requests are answered. At the limit it drops every connection
 * that is left: those that never sent a request, which `close` would wait for, and also requests that are still running,
 * such as one waiting for the database to wake up. Docker would kill the process after 10 seconds anyway.
 */
export function closeServer(server: Server, limitMs = 8_000): Promise<void> {
  // `close` drops the connections that are unused right now. One that still has to answer would stay open for the whole
  // keep-alive time after that.
  server.keepAliveTimeout = 1;
  const limit = setTimeout(() => server.closeAllConnections(), limitMs);
  return new Promise((resolve) => {
    server.close(() => {
      clearTimeout(limit);
      resolve();
    });
  });
}
