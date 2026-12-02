import { usage } from './api/usage/usage-data.js';
import { summarizeUsage } from '../lib/usage-metrics.js';
import Dashboard from './dashboard.js';

const date = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export default function Home() {
  const summary = summarizeUsage(usage);
  // Pass formatted text so hydration uses the same date labels as the server.
  const labels = summary.date ? {
    snapshot: date.format(new Date(summary.date)),
    previous: date.formatRange(new Date(summary.priorStart), new Date(summary.priorEnd)),
    latest: date.formatRange(new Date(summary.recentStart), new Date(summary.date)),
  } : null;

  return <Dashboard summary={summary} dateLabels={labels} />;
}
