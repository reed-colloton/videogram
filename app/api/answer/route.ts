import { jsonError, getKey, requestError, readInput } from '@/lib/server';
import {
  GenerationError,
  requestOpenRouter,
  providerFailure,
} from '@/lib/openrouter';
import { answerRequest, parseAnswer } from '@/lib/scene';
export async function POST(request: Request) {
  const error = await requestError(request);
  if (error) return error;
  let body;
  try {
    body = answerRequest(await readInput(request, 48000));
  } catch (e) {
    return jsonError((e as Error).message, 400);
  }
  const key = getKey();
  if (!key) return jsonError('Connect OpenRouter to ask new questions.', 503);
  try {
    const result = await requestOpenRouter(
      'chat/completions',
      body,
      key,
      request.signal,
    );
    if (!result.ok) throw providerFailure(result.status);
    const data = await result.json();
    if (data.error) throw providerFailure(data.error.code || 502);
    const choice = data.choices?.[0];
    if (choice?.finish_reason !== 'stop') throw new Error();
    return Response.json(parseAnswer(JSON.parse(choice.message.content)), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (e) {
    return e instanceof GenerationError
      ? jsonError(e.message, e.status)
      : jsonError('I couldn’t finish that answer. Try again.', 502);
  }
}
