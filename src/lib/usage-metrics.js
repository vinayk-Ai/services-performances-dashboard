function daysBefore(date, days) {
  const day = new Date(date + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 10);
}

function totals(rows) {
  const requests = rows.reduce((sum, row) => sum + row.requests, 0);
  const errors = rows.reduce((sum, row) => sum + row.errors, 0);
  return { requests, errors, errorRate: requests ? errors / requests : null };
}

function medianLatency(rows) {
  const values = rows.flatMap((row) => row.p95_ms === null ? [] : [row.p95_ms]).sort((a, b) => a - b);
  if (values.length < 4) return null;
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

export function summarizeUsage({ rows, dates, services }) {
  const date = dates.at(-1);
  if (!date) return { date: null, services: [] };
  const recentStart = daysBefore(date, 6);
  const priorStart = daysBefore(date, 13);

  const summaries = services.map((service) => {
    const history = rows.filter((row) => row.service === service);
    const latest = history.filter((row) => row.date === date);
    const recent = history.filter((row) => row.date >= recentStart);
    const prior = history.filter((row) => row.date >= priorStart && row.date < recentStart);
    const recentTotals = recent.length >= 4 ? totals(recent) : null;
    const priorTotals = prior.length >= 4 ? totals(prior) : null;
    const recentRate = recentTotals?.errorRate ?? null;
    const priorRate = priorTotals?.errorRate ?? null;
    const recentLatency = medianLatency(recent);
    const priorLatency = medianLatency(prior);
    const rateChange = recentRate !== null && priorRate !== null ? recentRate - priorRate : null;
    const latencyChange = recentLatency !== null && priorLatency !== null ? recentLatency - priorLatency : null;
    const risingErrors = rateChange !== null && rateChange >= Math.max(0.0025, priorRate * 0.5);
    const risingLatency = latencyChange !== null && latencyChange >= Math.max(50, priorLatency * 0.25);

    return {
      service,
      today: latest.length ? { ...totals(latest), latency: latest[0].p95_ms } : null,
      recentRate,
      priorRate,
      recentErrors: recentTotals?.errors ?? null,
      priorErrors: priorTotals?.errors ?? null,
      recentLatency,
      priorLatency,
      risingErrors,
      risingLatency,
    };
  });

  summaries.sort((a, b) =>
    Number(b.risingErrors || b.risingLatency) - Number(a.risingErrors || a.risingLatency)
    || (b.today?.errors ?? -1) - (a.today?.errors ?? -1)
    || a.service.localeCompare(b.service),
  );
  return { date, recentStart, priorStart, priorEnd: daysBefore(date, 7), services: summaries };
}
