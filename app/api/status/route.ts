import { getKey } from '@/lib/server';
export function GET() {
  return Response.json(
    {
      connected: Boolean(getKey()),
      realtime: Boolean(process.env.OPENAI_API_KEY),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
