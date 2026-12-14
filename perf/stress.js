// Stress: raise the request rate step by step to find where the app starts to degrade.
// Uses an arrival rate (iterations per second) so a slow app cannot hide behind fewer requests.
import { baseThresholds, journey, SCENARIO, summaryTrendStats } from './lib/config.js';
import { createUsers, myToken, userJourney } from './lib/quickpizza.js';
import { summaryFor } from './lib/summary.js';

const MAX_USERS = 200;

export const options = {
  summaryTrendStats,
  noUsageReport: true, // k6 sends anonymous usage stats by default; keep runs fully local
  scenarios: {
    [SCENARIO]: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: MAX_USERS,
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
    [journey('http_req_failed')]: [
      { threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' },
    ],
    [journey('http_req_duration')]: ['p(95)<2000'],
  },
};

// One account per virtual user k6 may start (maxVUs).
export const setup = () => ({ tokens: createUsers(MAX_USERS) });

export default function ({ tokens }) {
  userJourney(myToken(tokens));
}

export const handleSummary = summaryFor('stress');
