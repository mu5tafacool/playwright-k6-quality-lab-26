// Smoke: one user for 30 seconds. Proves the scripts and the app work; runs in CI.
import { baseThresholds, summaryTrendStats } from './lib/config.js';
import { createUser, userJourney } from './lib/quickpizza.js';
import { summaryFor } from './lib/summary.js';
import { sleep } from 'k6';

export const options = {
  summaryTrendStats,
  noUsageReport: true, // k6 sends anonymous usage stats by default; keep runs fully local
  vus: 1,
  duration: '30s',
  thresholds: {
    ...baseThresholds,
    http_req_duration: ['p(95)<500'],
    pizza_recommendation_time: ['p(95)<500'],
  },
};

export const setup = () => ({ token: createUser() });

export default function ({ token }) {
  userJourney(token);
  sleep(1);
}

export const handleSummary = summaryFor('smoke');
