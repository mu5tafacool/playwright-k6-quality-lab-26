import { journey } from './config.js';

/**
 * Writes a short markdown summary next to the normal console output.
 * CI appends the markdown file to the GitHub Actions job summary.
 */
export function summaryFor(name) {
  return function handleSummary(data) {
    // Journey traffic only: the users registered in setup() are not part of the result.
    const m = new Proxy(data.metrics, {
      get: (metrics, metric) => metrics[journey(metric)] || metrics[metric],
    });
    const ms = (metric, stat) =>
      metric && metric.values[stat] !== undefined ? `${metric.values[stat].toFixed(0)}ms` : '-';
    const pct = (metric) => (metric ? `${(metric.values.rate * 100).toFixed(2)}%` : '-');

    const failed = Object.entries(data.metrics)
      .filter(([, metric]) => metric.thresholds)
      .flatMap(([metricName, metric]) =>
        Object.entries(metric.thresholds)
          .filter(([, t]) => !t.ok)
          .map(([expr]) => `${metricName} ${expr}`),
      );

    const md = [
      `## k6 ${name}`,
      '',
      failed.length ? `**Thresholds failed:** ${failed.join(', ')}` : '**All thresholds passed**',
      '',
      '| Metric | Value |',
      '| --- | ---: |',
      `| Requests | ${m.http_reqs ? m.http_reqs.values.count : 0} |`,
      `| Failed requests | ${pct(m.http_req_failed)} |`,
      `| Checks passed | ${pct(m.checks)} |`,
      `| http_req_duration p(95) | ${ms(m.http_req_duration, 'p(95)')} |`,
      `| http_req_duration p(99) | ${ms(m.http_req_duration, 'p(99)')} |`,
      `| pizza_recommendation_time p(95) | ${ms(m.pizza_recommendation_time, 'p(95)')} |`,
      '',
    ].join('\n');

    return {
      stdout: md,
      [`perf/results/${name}-summary.md`]: md,
      [`perf/results/${name}-summary.json`]: JSON.stringify(data, null, 2),
    };
  };
}
