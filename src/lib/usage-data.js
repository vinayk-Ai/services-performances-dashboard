import source from '../../service-usage.json';
import { normalizeUsage } from './normalize.js';

export const usage = normalizeUsage(source);
