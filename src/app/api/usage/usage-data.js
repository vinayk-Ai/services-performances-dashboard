import source from './service-usage.json';
import { normalizeUsage } from '../../../lib/normalize.js';

export const usage = normalizeUsage(source);
