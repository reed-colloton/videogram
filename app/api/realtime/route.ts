import { jsonError, requestError, readInput } from '@/lib/server';
import { sessionConfig } from '@/lib/scene';
export async function POST(request: Request) {
  const error = await requestError(request);
  if (error) return error;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return jsonError('Voice calls need an OpenAI connection.', 503);
  const form = new FormData();
  try {
    const { sdp, voice } = await readInput(request, 32000);
    if (
      typeof sdp !== 'string' ||
      !sdp.startsWith('v=0') ||
      !/^m=audio /m.test(sdp)
    )
      throw new Error();
    form.set('sdp', sdp);
    form.set('session', JSON.stringify(sessionConfig(voice)));
  } catch {
    return jsonError('Invalid call offer.', 400);
  }
  try {
    const result = await fetch('https://api.openai.com/v1/realtime/calls', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(20000)]),
    });
    if (!result.ok) throw new Error();
    const answer = await result.text();
    if (!answer.startsWith('v=0')) throw new Error();
    return new Response(answer, {
      headers: {
        'Content-Type': 'application/sdp',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return jsonError('Could not connect the voice call. Try again.', 502);
  }
}
