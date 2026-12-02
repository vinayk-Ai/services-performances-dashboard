'use client';

import { useState } from 'react';

const number = new Intl.NumberFormat('en-US');
const formatRate = (value) => value == null ? '—' : (value * 100).toFixed(2) + '%';
const formatLatency = (value) => value == null ? '—' : number.format(value) + ' ms';
const formatCount = (value) => value == null ? '—' : number.format(value);

export default function Dashboard({ summary }) {
  const [selected, setSelected] = useState('');
  const visible = summary.services.filter((row) => !selected || row.service === selected);
  const alerts = visible.filter((row) => row.risingErrors || row.risingLatency);
  const highestErrors = visible.filter((row) => row.today).sort((a, b) => b.today.errors - a.today.errors)[0];
  const highestRate = visible.filter((row) => row.today?.errorRate != null)
    .sort((a, b) => b.today.errorRate - a.today.errorRate)[0];
  const cards = [
    { label: 'Services degrading', value: alerts.length, detail: 'Across the latest seven days' },
    { label: 'Most errors', value: formatCount(highestErrors?.today.errors), detail: highestErrors?.service },
    { label: 'Highest error rate', value: formatRate(highestRate?.today.errorRate),
      detail: highestRate && highestRate.service + ' · ' + formatCount(highestRate.today.requests) + ' requests' },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Service operations</h1>
          <p className="mt-1 text-sm text-slate-600">Latest data · {summary.date ?? 'Unavailable'}</p>
        </div>
        <label className="flex items-center gap-3 text-sm font-medium">
          Service
          <select className="rounded-lg border border-slate-300 bg-white px-3 py-2"
            value={selected} onChange={(event) => setSelected(event.target.value)}>
            <option value="">All services</option>
            {[...summary.services].sort((a, b) => a.service.localeCompare(b.service)).map(({ service }) =>
              <option key={service}>{service}</option>,
            )}
          </select>
        </label>
      </header>

      <section aria-label="Seven-day service alerts" aria-live="polite" className={
        'mb-5 rounded-xl border px-5 py-4 ' +
        (alerts.length ? 'border-amber-300 bg-amber-50 text-amber-950' : 'border-slate-200 bg-white')
      }>
        <h2 className="font-semibold">{alerts.length ? 'Investigate seven-day degradation' : 'No seven-day degradation flagged'}</h2>
        {summary.date && <p className="mt-1 text-sm">Comparing {summary.recentStart}–{summary.date} with {summary.priorStart}–{summary.priorEnd}</p>}
        {alerts.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {alerts.map((row) => (
              <li key={row.service}>
                <strong>{row.service}</strong>
                {row.risingErrors && <> · Error rate {formatRate(row.priorRate)} → {formatRate(row.recentRate)}</>}
                {row.risingLatency && <> · Median daily p95 {formatLatency(row.priorLatency)} → {formatLatency(row.recentLatency)}</>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <dl className="mb-6 grid gap-3 sm:grid-cols-3">
        {cards.map(({ label, value, detail }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white px-5 py-4">
            <dt className="text-sm font-medium text-slate-600">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">{value}</dd>
            {detail && <dd className="mt-1 text-sm text-slate-600">{detail}</dd>}
          </div>
        ))}
      </dl>

      <section className="rounded-xl border border-slate-200 bg-white">
        <h2 className="px-5 py-4 font-semibold">Service summary</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm tabular-nums" aria-label="Latest-day service metrics and seven-day status">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                {['Service', '7-day status', 'Requests', 'Errors', 'Error rate', 'p95 latency'].map((label) =>
                  <th key={label} scope="col" className="whitespace-nowrap px-5 py-3 font-medium">{label}</th>,
                )}
              </tr>
            </thead>
            <tbody>
              {visible.map(({ service, today, risingErrors, risingLatency }) => (
                <tr key={service} className="border-t border-slate-100">
                  <th scope="row" className="whitespace-nowrap px-5 py-3 font-semibold">{service}</th>
                  <td className="whitespace-nowrap px-5 py-3">
                    {risingErrors || risingLatency
                      ? <span className="font-semibold text-amber-900">Degrading</span>
                      : 'No alert'}
                  </td>
                  <td className="px-5 py-3">{formatCount(today?.requests)}</td>
                  <td className="px-5 py-3">{formatCount(today?.errors)}</td>
                  <td className="px-5 py-3">{formatRate(today?.errorRate)}</td>
                  <td className="whitespace-nowrap px-5 py-3">{formatLatency(today?.latency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
