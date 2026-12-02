import { usage } from './api/usage/usage-data.js';
import { summarizeUsage } from '../lib/usage-metrics.js';
import Dashboard from './dashboard.js';

export default function Home() {
  return <Dashboard summary={summarizeUsage(usage)} />;
}
