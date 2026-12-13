import assert from 'node:assert/strict';
// Test-only external-service boundary. Never loaded by npm start or deployed.
const nativeFetch = globalThis.fetch;
const fixtureSlide = {
  title: 'Water expands',
  eyebrow: 'WHY ICE FLOATS',
  body: 'Ice is less dense than liquid water.',
  points: ['Hydrogen bonds', 'Open structure', 'Lower density'],
  narration:
    'Water molecules form an open crystal structure when they freeze. The same mass takes up more space, so ice is less dense than liquid water and floats.',
  visualBrief:
    'A diagram comparing closely packed liquid water with an open ice lattice.',
};
globalThis.fetch = async (input, init) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  if (url === 'https://www.gstatic.com/iap/verify/public_key')
    return Response.json({ fixture: process.env.VIDEOGRAM_TEST_PUBLIC_KEY });
  if (url === 'https://api.openai.com/v1/realtime/calls') {
    assert.equal(init.headers.Authorization, 'Bearer test-call-key');
    assert.match(init.body.get('sdp'), /m=audio/);
    const config = JSON.parse(init.body.get('session'));
    assert.equal(config.model, 'gpt-realtime-2');
    assert.equal(config.audio.input.turn_detection.interrupt_response, true);
    assert.equal(config.audio.output.voice, 'marin');
    assert.deepEqual(
      config.tools.map((tool) => tool.name),
      ['show_visual', 'get_weather'],
    );
    return new Response('v=0\r\n');
  }
  if (url.startsWith('https://openrouter.ai/api/v1/')) {
    const body = JSON.parse(init.body);
    if (url.endsWith('/chat/completions')) {
      assert.equal(body.model, 'google/gemini-4-neon');
      if (body.response_format.json_schema.name === 'conversation') {
        return Response.json({
          choices: [
            {
              finish_reason: 'stop',
              message: {
                content: JSON.stringify({
                  answer: '',
                  subject: 'Ice cube',
                  city: '',
                }),
              },
            },
          ],
        });
      }
      const count =
        body.response_format.json_schema.schema.properties.slides.minItems;
      return Response.json({
        choices: [
          {
            finish_reason: 'stop',
            message: {
              content: JSON.stringify({
                title: 'Why ice floats',
                slides: Array.from({ length: count }, () => fixtureSlide),
              }),
            },
          },
        ],
      });
    }
    if (url.endsWith('/audio/speech')) {
      assert.equal(body.model, 'elevenlabs/eleven-v4');
      assert.equal(body.response_format, 'mp3');
      return new Response(new Uint8Array([73, 68, 51, 4, 0, 0]), {
        headers: { 'Content-Type': 'audio/mpeg' },
      });
    }
    if (url.endsWith('/images')) {
      assert.equal(body.model, 'google/gemini-nano-banana-3');
      assert.equal(body.resolution, '2K');
      if (body.aspect_ratio === '1:1')
        assert.equal(body.background, 'transparent');
      return Response.json({
        data: [
          {
            b64_json:
              'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==',
          },
        ],
      });
    }
    throw new Error('Unexpected OpenRouter test route.');
  }
  return nativeFetch(input, init);
};
