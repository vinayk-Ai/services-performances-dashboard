import { usage } from './usage-data.js';

export function GET() {
  return Response.json(usage);
}
