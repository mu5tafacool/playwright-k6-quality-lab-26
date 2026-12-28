/**
 * Small local server for the A/B test: gives a user their variant and collects events in memory.
 *
 *   GET  /users/{user}/variant   { "variant": "A" }
 *   POST /events                 { "user", "variant", "name" } -> 201, or 400 when it is wrong
 *   GET  /users/{user}/events    what was saved for one user
 *   GET  /results                users with a pizza and users who rated, per variant
 *   PUT  /users/{user}/fault     { "fault": "variant-error" }: tests only, for this user only
 */
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { text } from 'node:stream/consumers';
import { setTimeout as delay } from 'node:timers/promises';
import { parseEvent, resultsOf, variantOf, type ExperimentEvent } from './experiment';

export const AB_PORT = 3334;

/** What a test can break for its own user, so tests never disturb each other. */
export const FAULTS = ['variant-error', 'variant-slow', 'events-error'] as const;
export type Fault = (typeof FAULTS)[number];

// Longer than any wait in the tests, so an app that waits for this answer fails them.
const SLOW_MS = 60_000;

interface Reply {
  status: number;
  body: unknown;
}

const reply = (status: number, body: unknown): Reply => ({ status, body });

async function jsonOf(request: IncomingMessage): Promise<unknown> {
  try {
    return JSON.parse(await text(request));
  } catch {
    return undefined;
  }
}

export function createAbServer(): Server {
  const events: ExperimentEvent[] = [];
  const faults = new Map<string, Fault>();

  async function variantFor(user: string): Promise<Reply> {
    if (faults.get(user) === 'variant-error') return reply(500, { error: 'fault: variant-error' });
    // `ref: false`: a waiting answer does not keep the process alive.
    if (faults.get(user) === 'variant-slow') await delay(SLOW_MS, undefined, { ref: false });
    return reply(200, { variant: variantOf(user) });
  }

  function save(body: unknown): Reply {
    const event = parseEvent(body);
    if (!event) return reply(400, { error: 'expected user, variant (A or B) and a known name' });
    if (faults.get(event.user) === 'events-error') {
      return reply(500, { error: 'fault: events-error' });
    }
    events.push(event);
    return reply(201, event);
  }

  function setFault(user: string, body: unknown): Reply {
    const fault = FAULTS.find((known) => known === (body as { fault?: unknown } | null)?.fault);
    if (!fault) return reply(400, { error: `expected a fault: ${FAULTS.join(', ')}` });
    faults.set(user, fault);
    return reply(200, { user, fault });
  }

  async function answer(request: IncomingMessage): Promise<Reply> {
    const path = (request.url ?? '').split('?')[0]!;
    const [, encodedUser, resource] = /^\/users\/([^/]+)\/(\w+)$/.exec(path) ?? [];
    const route = `${request.method} ${encodedUser ? `/users/{user}/${resource}` : path}`;
    const user = decodeURIComponent(encodedUser ?? '');
    switch (route) {
      case 'GET /users/{user}/variant':
        return variantFor(user);
      case 'GET /users/{user}/events':
        return reply(
          200,
          events.filter((event) => event.user === user),
        );
      case 'PUT /users/{user}/fault':
        return setFault(user, await jsonOf(request));
      case 'POST /events':
        return save(await jsonOf(request));
      case 'GET /results':
        return reply(200, resultsOf(events));
      default:
        return reply(404, { error: `no such route: ${route}` });
    }
  }

  return createServer((request, response) => {
    void answer(request)
      .catch((): Reply => reply(400, { error: 'the request could not be read' }))
      .then(({ status, body }) => {
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(body));
      });
  });
}

/** Only on this computer (127.0.0.1); the Android emulator and iOS simulator still reach it. */
export function startAbServer(port = AB_PORT): Promise<Server> {
  const server = createAbServer();
  return new Promise((resolve, reject) => {
    server.once('error', (error: NodeJS.ErrnoException) => {
      reject(
        error.code === 'EADDRINUSE'
          ? new Error(`Port ${port} is in use. Is "npm run ab:server" still running? Stop it.`)
          : error,
      );
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}
