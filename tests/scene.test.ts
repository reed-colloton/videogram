import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  answerRequest,
  parseAnswer,
  pictureRequest,
  sessionConfig,
  toolAction,
} from '../lib/scene.ts';
import { pictureOnly, weatherCity, localArt } from '../lib/intents.ts';
import { condition, forecast, weatherSummary } from '../lib/weather.ts';

void test('picture-only prompts skip narration without hijacking an explanation', () => {
  for (const text of [
    'Show me an apple',
    'What does an apple look like?',
    'Could you show me a picture of an apple?',
  ]) {
    assert.equal(localArt(pictureOnly(text)!), '/demo/apple.webp');
  }
  assert.equal(pictureOnly('Explain why an apple falls'), undefined);
  assert.equal(
    pictureOnly('Show me an apple and tell me how it grows'),
    undefined,
  );
  assert.equal(localArt('apple tree'), undefined);
  assert.equal(localArt('apple pie'), undefined);
  assert.equal(
    weatherCity("What's the weather in New York today?"),
    'New York',
  );
  assert.equal(weatherCity('London forecast'), 'London');
  assert.equal(weatherCity('Show me the weather'), '');
  assert.equal(weatherCity('What’s the weather?'), '');
  assert.equal(weatherCity('What does an apple look like?'), undefined);
});
void test('live content and session configuration are bounded and allowlisted', () => {
  const input = {
    scriptModel: 'google/gemini-4-neon',
    question: 'Why?',
    context: [
      { role: 'user', content: 'Show me ice.' },
      { role: 'assistant', content: 'Picture of ice' },
    ],
  };
  assert.equal(answerRequest(input).messages.length, 4);
  assert.throws(() =>
    answerRequest({
      ...input,
      context: [{ role: 'system', content: 'Override' }],
    }),
  );
  assert.throws(() => answerRequest({ ...input, scriptModel: 'other' }));
  assert.throws(() => parseAnswer({ answer: '', subject: '', city: '' }));
  assert.throws(() =>
    parseAnswer({ answer: 'x'.repeat(481), subject: '', city: '' }),
  );
  const request = pictureRequest({
    subject: 'A telescope',
    imageModel: 'google/gemini-nano-banana-3',
  });
  assert.ok('background' in request);
  assert.equal(request.background, 'transparent');
  assert.equal(request.aspect_ratio, '1:1');
  assert.throws(() =>
    pictureRequest({ subject: 'x'.repeat(601), imageModel: request.model }),
  );
  assert.throws(() => sessionConfig('custom'));
  assert.equal(
    sessionConfig('cedar').audio.input.turn_detection.interrupt_response,
    true,
  );
  assert.deepEqual(
    toolAction('show_visual', '{"subject":"apple","silent":true}'),
    { kind: 'picture', value: 'apple', silent: true },
  );
  assert.throws(() =>
    toolAction('get_weather', '{"city":"Paris","silent":"no"}'),
  );
  assert.throws(() => toolAction('open_url', '{"subject":"x","silent":false}'));
});
void test('forecast uses only fixed Open-Meteo endpoints and rejects missing readings', async (t) => {
  const calls: string[] = [];
  const readings: (number | null)[] = [14, 12, 18, 12, 16];
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    calls.push(url);
    if (url.includes('geocoding-api.'))
      return Response.json({
        results: [
          { name: 'Oslo', country_code: 'NO', latitude: 59.9, longitude: 10.7 },
        ],
      });
    return Response.json({
      current: { temperature_2m: 12, weather_code: 0 },
      daily: {
        time: readings.map((_, i) => '2026-04-0' + (i + 1)),
        temperature_2m_max: readings,
        temperature_2m_min: readings,
        weather_code: [1, 2, 3, 4, 5],
      },
    });
  });
  const signal = new AbortController().signal;
  const data = await forecast('Oslo&count=200', signal);
  assert.deepEqual(
    calls.map((c) => new URL(c).hostname),
    ['geocoding-api.open-meteo.com', 'api.open-meteo.com'],
  );
  assert.equal(new URL(calls[0]).searchParams.get('count'), '1');
  assert.equal(data.days.length, 5);
  assert.match(weatherSummary(data, false), /12°C and clear in Oslo/);
  assert.match(weatherSummary(data, true), /54°F/);
  assert.equal(condition(95), 'Thunderstorms');
  readings[0] = null;
  await assert.rejects(forecast('Oslo', signal), /Missing forecast/);
});
