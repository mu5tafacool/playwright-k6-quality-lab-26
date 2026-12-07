import { check, fail, group } from 'k6';
import http from 'k6/http';
import { Trend } from 'k6/metrics';
import { BASE_URL } from './config.js';

/** Time to get a recommendation, tracked on its own so thresholds can target it. */
export const recommendationTime = new Trend('pizza_recommendation_time', true);

const json = { 'Content-Type': 'application/json' };

/** Registers one user for the whole run and returns its token (called from setup()). */
export function createUser() {
  const user = {
    username: `k6_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6)}`,
    password: `pw_${Math.random().toString(36).slice(2, 12)}`,
  };
  const created = http.post(`${BASE_URL}/api/users`, JSON.stringify(user), { headers: json });
  if (created.status !== 201) fail(`setup: register returned ${created.status}`);

  const login = http.post(`${BASE_URL}/api/users/token/login`, JSON.stringify(user), {
    headers: json,
  });
  if (login.status !== 200) fail(`setup: login returned ${login.status}`);
  return login.json('token');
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
