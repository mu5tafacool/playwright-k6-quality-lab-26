// Stress: raise the request rate step by step to find where the app starts to degrade.
// Uses an arrival rate (iterations per second) so a slow app cannot hide behind fewer requests.
import { baseThresholds, summaryTrendStats } from './lib/config.js';
import { createUser, userJourney } from './lib/quickpizza.js';
import { summaryFor } from './lib/summary.js';

export const options = {
  summaryTrendStats,
  noUsageReport: true, // k6 sends anonymous usage stats by default; keep runs fully local
  scenarios: {
    rising_rate: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 200,
      stages: [
        { duration: '1m', target: 20 },
        { duration: '1m', target: 50 },
        { duration: '1m', target: 100 },
        { duration: '30s', target: 0 },
      ],
    },
  },
  thresholds: {
    ...baseThresholds,
    // Looser limits: stress is about where it breaks, but stop early if it clearly has.
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' }],
    http_req_duration: ['p(95)<2000'],
  },
};

export const setup = () => ({ token: createUser() });

export default function ({ token }) {
  userJourney(token);
}

export const handleSummary = summaryFor('stress');
