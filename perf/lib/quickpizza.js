import { check, fail, group } from 'k6';
import exec from 'k6/execution';
import http from 'k6/http';
import { Trend } from 'k6/metrics';
import { BASE_URL } from './config.js';

/** Time to get a recommendation, tracked on its own so thresholds can target it. */
export const recommendationTime = new Trend('pizza_recommendation_time', true);

const json = { 'Content-Type': 'application/json' };

const runId = Date.now().toString(36);

/**
 * Registers `count` users and returns their tokens (called from setup(), once per run).
 * Real traffic comes from many users, so every virtual user signs in as its own user: one
 * account's data (its ratings list) stays the size a real user's would, and no single account
 * becomes a hot spot. Users are created in parallel batches to keep setup() short.
 */
export function createUsers(count, batchSize = 20) {
  const tokens = [];
  for (let start = 0; start < count; start += batchSize) {
    const users = Array.from({ length: Math.min(batchSize, count - start) }, (_, i) => ({
      username: `k6_${runId}_${start + i}`,
      password: `pw_${Math.random().toString(36).slice(2, 12)}`,
    }));
    const post = (path, user) => [
      'POST',
      `${BASE_URL}${path}`,
      JSON.stringify(user),
      { headers: json, tags: { name: `setup ${path}` } },
    ];

    for (const res of http.batch(users.map((u) => post('/api/users', u)))) {
      if (res.status !== 201) fail(`setup: register returned ${res.status}`);
    }
    for (const res of http.batch(users.map((u) => post('/api/users/token/login', u)))) {
      if (res.status !== 200) fail(`setup: login returned ${res.status}`);
      tokens.push(res.json('token'));
    }
  }
  return tokens;
}

/** The token of this virtual user's own account. Needs as many tokens as the run has VUs. */
export function myToken(tokens) {
  return tokens[(exec.vu.idInTest - 1) % tokens.length];
}

function auth(token) {
  return { headers: { ...json, Authorization: `Token ${token}` } };
}

/**
 * One user journey: ask for a pizza, sometimes rate it, then read the ratings.
 * Requests are tagged by name so results group per endpoint, not per URL.
 */
export function userJourney(token) {
  let pizzaId;

  group('recommend', () => {
    const res = http.post(
      `${BASE_URL}/api/pizza`,
      JSON.stringify({ maxNumberOfToppings: 5, mustBeVegetarian: Math.random() < 0.3 }),
      { ...auth(token), tags: { name: 'POST /api/pizza' } },
    );
    recommendationTime.add(res.timings.duration);
    check(res, {
      'pizza: status 200': (r) => r.status === 200,
      'pizza: has ingredients': (r) => (r.json('pizza.ingredients') || []).length > 0,
    });
    pizzaId = res.status === 200 ? res.json('pizza.id') : undefined;
  });

  if (pizzaId && Math.random() < 0.5) {
    group('rate', () => {
      const res = http.post(
        `${BASE_URL}/api/ratings`,
        JSON.stringify({ pizza_id: pizzaId, stars: 1 + Math.floor(Math.random() * 5) }),
        { ...auth(token), tags: { name: 'POST /api/ratings' } },
      );
      check(res, { 'rate: status 201': (r) => r.status === 201 });
    });
  }

  group('list ratings', () => {
    const res = http.get(`${BASE_URL}/api/ratings`, {
      ...auth(token),
      tags: { name: 'GET /api/ratings' },
    });
    check(res, { 'ratings: status 200': (r) => r.status === 200 });
  });
}
