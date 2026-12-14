// Shared settings for every k6 script. Only ever point this at the local QuickPizza.
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';

/** Every script runs its traffic in a scenario with this name. */
export const SCENARIO = 'journey';

/**
 * A metric counted for the user journeys only. setup() registers a pool of users before the test,
 * and k6 counts those requests in the plain metrics too; the scenario tag leaves them out.
 */
export const journey = (metric) => `${metric}{scenario:${SCENARIO}}`;

/** Thresholds every scenario must meet; scenarios add or tighten their own. */
export const baseThresholds = {
  [journey('http_reqs')]: ['count>0'],
  [journey('checks')]: ['rate>0.99'],
  [journey('http_req_failed')]: ['rate<0.01'],
};

/** Percentiles to compute; k6 leaves out p(99) unless asked. */
export const summaryTrendStats = ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'];
