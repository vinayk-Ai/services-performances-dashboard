'use client';

import { useState } from 'react';

const number = new Intl.NumberFormat('en-US');
const formatRate = (value) => value == null ? '—' : (value * 100).toFixed(2) + '%';
const formatLatency = (value) => value == null ? '—' : number.format(value) + ' ms';
const formatCount = (value) => value == null ? '—' : number.format(value);
const formatErrors = (count, rate) => count == null ? 'Insufficient data'
  : rate == null ? formatCount(count) : formatCount(count) + ' (' + formatRate(rate) + ')';

export default function Dashboard({ summary, dateLabels }) {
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
          <p className="mt-1 text-sm text-slate-600">Latest snapshot · {dateLabels?.snapshot ?? 'Unavailable'}</p>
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
        <h2 className="text-lg font-semibold">
          {alerts.length ? 'Services that need attention' : 'No service alerts for the latest 7 days'}
        </h2>
        {alerts.length > 0 && (
          <div className="mt-3 grid gap-3">
            {alerts.map((row) => (
              <div key={row.service} className="rounded-lg border border-amber-200 bg-white/75 px-3 py-2.5 sm:px-4">
                <table className="w-full table-fixed text-left text-sm tabular-nums">
                  <caption className="mb-2 text-left">
                    <span className="block text-base font-semibold">Affected service: {row.service}</span>
                    <span className="mt-0.5 block">
                      {row.risingErrors && row.risingLatency ? 'A higher share of requests failed, and responses took longer.'
                        : row.risingErrors ? 'A higher share of requests failed.'
                          : 'Responses took longer.'}
                    </span>
                  </caption>
                  <thead className="border-b border-amber-200">
                    <tr>
                      <th scope="col" className="w-[34%] pb-2 pr-2 font-medium">Metric</th>
                      <th scope="col" className="pb-2 pr-2 font-medium">
                        Previous 7 days
                        <span className="mt-0.5 block text-xs font-normal text-slate-700">{dateLabels.previous}</span>
                      </th>
                      <th scope="col" className="pb-2 font-semibold">
                        Latest 7 days
                        <span className="mt-0.5 block text-xs font-normal text-slate-700">{dateLabels.latest}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className="py-1.5 pr-2 font-medium">Failed requests (% of all requests)</th>
                      <td className="pr-2">{formatErrors(row.priorErrors, row.priorRate)}</td>
                      <td className="font-semibold">{formatErrors(row.recentErrors, row.recentRate)}</td>
                    </tr>
                    {row.risingLatency && (
                      <tr>
                        <th scope="row" className="py-1.5 pr-2 font-medium">Slow response time (p95)</th>
                        <td>{formatLatency(row.priorLatency)}</td>
                        <td className="font-semibold">{formatLatency(row.recentLatency)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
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
                {['Service', '7-day status', 'Requests', 'Errors', 'Error rate', 'p95 latency'].map((label, index) =>
                  <th key={label} scope="col" className={'whitespace-nowrap px-5 py-3 font-medium' + (index >= 2 ? ' text-right' : '')}>{label}</th>,
                )}
              </tr>
            </thead>
            <tbody>
              {visible.map(({ service, today, risingErrors, risingLatency }) => (
                <tr key={service} className="border-t border-slate-100">
                  <th scope="row" className="sticky left-0 whitespace-nowrap bg-white px-5 py-3 font-semibold">{service}</th>
                  <td className="whitespace-nowrap px-5 py-3">
                    {risingErrors || risingLatency
                      ? <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-950">Degrading</span>
                      : 'No alert'}
                  </td>
                  <td className="px-5 py-3 text-right">{formatCount(today?.requests)}</td>
                  <td className="px-5 py-3 text-right">{formatCount(today?.errors)}</td>
                  <td className="px-5 py-3 text-right">{formatRate(today?.errorRate)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">{formatLatency(today?.latency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
