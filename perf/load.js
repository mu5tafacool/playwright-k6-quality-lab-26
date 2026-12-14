// Load: expected traffic. Ramp to 20 users, hold, ramp down.
import { baseThresholds, journey, SCENARIO, summaryTrendStats } from './lib/config.js';
import { createUsers, myToken, userJourney } from './lib/quickpizza.js';
import { summaryFor } from './lib/summary.js';
import { sleep } from 'k6';

const MAX_USERS = 20;

export const options = {
  summaryTrendStats,
  noUsageReport: true, // k6 sends anonymous usage stats by default; keep runs fully local
  scenarios: {
    [SCENARIO]: {
      executor: 'ramping-vus',
      stages: [
        { duration: '30s', target: MAX_USERS },
        { duration: '2m', target: MAX_USERS },
        { duration: '30s', target: 0 },
      ],
    },
  },
  thresholds: {
    ...baseThresholds,
    [journey('http_req_duration')]: ['p(95)<800', 'p(99)<1500'],
    'http_req_duration{name:POST /api/pizza}': ['p(95)<1000'],
    pizza_recommendation_time: ['p(95)<1000'],
  },
};

// One account per virtual user.
export const setup = () => ({ tokens: createUsers(MAX_USERS) });

export default function ({ tokens }) {
  userJourney(myToken(tokens));
  sleep(1 + Math.random()); // think time between journeys
}

export const handleSummary = summaryFor('load');
