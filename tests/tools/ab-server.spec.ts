import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, tag, test } from '@/fixtures/baseTest';
import {
  parseEvent,
  resultsOf,
  variantOf,
  type ExperimentEvent,
} from '../../tools/ab-server/experiment';
import { startAbServer } from '../../tools/ab-server/server';

const event: ExperimentEvent = { user: 'ayse', variant: 'A', name: 'variant_shown' };

const wrongEvents: { problem: string; body: unknown }[] = [
  { problem: 'no user', body: { variant: 'A', name: 'variant_shown' } },
  { problem: 'an empty user', body: { ...event, user: '' } },
  { problem: 'no variant', body: { user: 'ayse', name: 'variant_shown' } },
  { problem: 'an unknown variant', body: { ...event, variant: 'C' } },
  { problem: 'an unknown name', body: { ...event, name: 'pizza_eaten' } },
  { problem: 'no fields at all', body: null },
];

test.describe('A/B test: groups and results', { tag: [tag.framework, tag.experiment] }, () => {
  test('keeps the group of a name', () => {
    // Fixed values: a change of the formula would move users to the other group mid-experiment.
    expect(['ayse', 'mehmet', 'zeynep', 'can'].map(variantOf)).toEqual(['B', 'B', 'A', 'B']);
  });

  test('splits 10,000 names about in half', () => {
    const names = Array.from({ length: 10_000 }, (_, i) => `user_${i}`);

    const inB = names.filter((name) => variantOf(name) === 'B').length;

    expect(inB).toBeGreaterThan(4_800);
    expect(inB).toBeLessThan(5_200);
  });

  for (const { problem, body } of wrongEvents) {
    test(`refuses an event with ${problem}`, { tag: [tag.validation] }, () => {
      expect(parseEvent(body)).toBeUndefined();
    });
  }

  test('counts users who rated among users who got a pizza', () => {
    const events: ExperimentEvent[] = [
      { user: 'a1', variant: 'A', name: 'pizza_recommended' },
      { user: 'a1', variant: 'A', name: 'pizza_recommended' },
      { user: 'a1', variant: 'A', name: 'pizza_rated' },
      { user: 'a1', variant: 'A', name: 'pizza_rated' },
      { user: 'a2', variant: 'A', name: 'pizza_recommended' },
      { user: 'b1', variant: 'B', name: 'variant_shown' },
    ];

    expect(resultsOf(events)).toEqual({
      A: { recommended: 2, rated: 1, rate: 0.5 },
      B: { recommended: 0, rated: 0, rate: null },
    });
  });
});

test.describe('A/B test: server', { tag: [tag.framework, tag.experiment] }, () => {
  let server: Server;
  let url: string;

  const send = (method: string, path: string, body: unknown) =>
    fetch(`${url}${path}`, { method, body: JSON.stringify(body) });
  const read = async (path: string) => (await fetch(`${url}${path}`)).json();

  test.beforeEach(async () => {
    server = await startAbServer(0);
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  test.afterEach(() => {
    server.close();
    server.closeAllConnections();
  });

  test('gives the same user the same group 100 times', async () => {
    const answers = await Promise.all(
      Array.from({ length: 100 }, () => read('/users/ayse/variant')),
    );

    expect(answers).toEqual(Array(100).fill({ variant: variantOf('ayse') }));
  });

  test('saves an event for its own user only', async () => {
    expect((await send('POST', '/events', event)).status).toBe(201);

    expect(await read('/users/ayse/events')).toEqual([event]);
    expect(await read('/users/mehmet/events')).toEqual([]);
  });

  test('answers 400 to a wrong event and saves nothing', { tag: [tag.validation] }, async () => {
    const response = await send('POST', '/events', { user: 'ayse', name: 'variant_shown' });

    expect(response.status).toBe(400);
    expect(await read('/users/ayse/events')).toEqual([]);
  });

  test('breaks only the user a test asks for', async () => {
    await send('PUT', '/users/ayse/fault', { fault: 'variant-error' });

    expect((await fetch(`${url}/users/ayse/variant`)).status).toBe(500);
    expect((await fetch(`${url}/users/mehmet/variant`)).status).toBe(200);
  });

  test('says what to do when the port is in use', async () => {
    const { port } = server.address() as AddressInfo;

    await expect(startAbServer(port)).rejects.toThrow(`Port ${port} is in use`);
  });
});
