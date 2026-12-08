// Load: expected traffic. Ramp to 20 users, hold, ramp down.
import { baseThresholds, summaryTrendStats } from './lib/config.js';
import { createUser, userJourney } from './lib/quickpizza.js';
import { summaryFor } from './lib/summary.js';
import { sleep } from 'k6';

export const options = {
  summaryTrendStats,
  noUsageReport: true, // k6 sends anonymous usage stats by default; keep runs fully local
  stages: [
    { duration: '30s', target: 20 },
    { duration: '2m', target: 20 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    ...baseThresholds,
    http_req_duration: ['p(95)<800', 'p(99)<1500'],
    'http_req_duration{name:POST /api/pizza}': ['p(95)<1000'],
    pizza_recommendation_time: ['p(95)<1000'],
  },
};

export const setup = () => ({ token: createUser() });

export default function ({ token }) {
  userJourney(token);
  sleep(1 + Math.random()); // think time between journeys
}

export const handleSummary = summaryFor('load');
