import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUsage } from '../src/lib/normalize.js';

const payment = Object.freeze({
  date: '2026-10-19', service: 'payments-api', region: 'ap-south-1',
  requests: 95398, errors: 445, p95_ms: 183, cost_usd: 96.98,
});

test('deduplicates rows and prefers the canonical identifier in either input order', () => {
  const conflict = Object.freeze({ ...payment, service: 'Payments-API', requests: 588035 });
  for (const input of [[conflict, payment, payment], [payment, payment, conflict]]) {
    const { rows, issues } = normalizeUsage(Object.freeze(input));
    assert.deepEqual(rows, [payment]);
    assert.deepEqual(issues.map(({ type }) => type).sort(), [
      'conflict', 'duplicate', 'normalized-identifier',
    ]);
    assert.deepEqual(issues.find(({ type }) => type === 'conflict').discarded, conflict);
  }
});

test('preserves traffic and missing latency, clears negative cost, and reports coverage gaps', () => {
  const search = Object.freeze({
    ...payment, date: '2026-10-09', service: 'search', p95_ms: null, cost_usd: -130.28,
  });
  const { rows, issues } = normalizeUsage(Object.freeze([payment, search]));
  assert.deepEqual(rows, [{ ...search, cost_usd: null }, payment]);
  assert.equal(issues.find(({ type }) => type === 'negative-cost').value, -130.28);
  assert.ok(issues.some(({ type }) => type === 'missing-latency'));
  assert.ok(issues.some(({ type }) => type === 'out-of-order-dates'));
  assert.ok(issues.some(({ type, date, service }) =>
    type === 'missing-service-day' && date === payment.date && service === search.service,
  ));
});
