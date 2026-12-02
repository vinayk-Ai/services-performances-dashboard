import { usage } from '../../../lib/usage-data.js';

export function GET() {
  return Response.json(usage);
}
