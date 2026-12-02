export function normalizeUsage(input) {
  const records = new Map();
  const issues = [];

  for (const original of input) {
    const service = original.service.trim().toLowerCase();
    const region = original.region.trim().toLowerCase();
    const canonical = original.service === service && original.region === region;
    const key = [original.date, service, region].join('/');
    const row = { ...original, service, region };

    if (!canonical) issues.push({ type: 'normalized-identifier', key, originalService: original.service, originalRegion: original.region });
    if (row.p95_ms === null) issues.push({ type: 'missing-latency', key });
    if (row.cost_usd < 0) {
      issues.push({ type: 'negative-cost', key, value: row.cost_usd });
      row.cost_usd = null;
    }

    const previous = records.get(key);
    if (previous) {
      const duplicate = ['requests', 'errors', 'p95_ms', 'cost_usd'].every(
        (metric) => previous.original[metric] === original[metric],
      );
      const replace = canonical && !previous.canonical;
      issues.push({
        type: duplicate ? 'duplicate' : 'conflict',
        key,
        ...(duplicate ? {} : { discarded: replace ? previous.original : original }),
      });
      if (!replace) continue;
    }
    records.set(key, { row, canonical, original });
  }

  if (input.some((row, index) => index > 0 && row.date < input[index - 1].date)) {
    issues.push({ type: 'out-of-order-dates' });
  }

  const rows = [...records.keys()].sort().map((key) => records.get(key).row);
  const dates = [...new Set(rows.map((row) => row.date))];
  const services = [...new Set(rows.map((row) => row.service))].sort();
  for (const date of dates) {
    for (const service of services) {
      if (!rows.some((row) => row.date === date && row.service === service)) {
        issues.push({ type: 'missing-service-day', date, service });
      }
    }
  }

  return { rows, dates, services, issues };
}
