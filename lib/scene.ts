import { SCRIPT_MODELS, IMAGE_MODELS, selectedModel } from './models.ts';
import { validateContext } from './conversation.ts';

export const CALL_VOICES = ['marin', 'cedar'] as const;
const direction = `You are Videogram, having a natural conversation with one person. Answer directly in one or two short sentences. Match their language. No greetings between turns, filler, process narration, tool names, talk of calling tools or announcements about visuals. You share a screen. Add one visual when it genuinely helps, skipping it for ordinary conversation. For a request to see something or "what does X look like?", show it in complete silence unless asked to explain. For a visual, describe the subject and composition independently of the conversation. Resolve references to earlier turns. Never invent live information.`;

export function sessionConfig(voice: unknown) {
  if (!CALL_VOICES.some((v) => v === voice))
    throw new Error('Unknown call voice.');
  return {
    type: 'realtime',
    model: 'gpt-realtime-2',
    audio: {
      input: {
        turn_detection: {
          type: 'semantic_vad',
          interrupt_response: true,
          create_response: true,
        },
      },
      output: { voice },
    },
    instructions:
      direction +
      ` Use show_visual to change the scene. Use the single word apple for a plain red apple, sunglasses for a basic pair of sunglasses, or satellite for a GPS satellite so the screen can show it instantly. For explanations continue speaking naturally while the picture renders. Set silent=true for purely visual requests and produce only a tool call with no speech. For forecasts use get_weather first and base the answer on its result. Ask for a city if unknown. Never guess the user's location. Use silent=true if they just want to see the forecast.`,
    tools: [
      {
        type: 'function',
        name: 'show_visual',
        description: 'Illustrate a subject or concept on the shared screen.',
        parameters: parameters(
          'subject',
          'One isolated subject or clear illustration, up to 600 characters.',
        ),
      },
      {
        type: 'function',
        name: 'get_weather',
        description:
          'Display the current weather and five-day forecast for a specified city.',
        parameters: parameters('city', 'City name, up to 80 characters.'),
      },
    ],
  };
}
function parameters(field: string, description: string) {
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      [field]: { type: 'string', description },
      silent: {
        type: 'boolean',
        description: 'True to display without any speech.',
      },
    },
    required: [field, 'silent'],
  };
}
function bounded(value: unknown, max: number) {
  if (typeof value !== 'string' || value.length > max)
    throw new Error('Invalid message.');
  return value.trim();
}
export function toolAction(name: unknown, args: unknown) {
  if (typeof args !== 'string' || args.length > 4096)
    throw new Error('Invalid arguments.');
  const { subject, city, silent } = JSON.parse(args) as Record<string, unknown>;
  if (typeof silent !== 'boolean') throw new Error('Missing display mode.');
  if (name === 'show_visual') {
    const value = bounded(subject, 600);
    if (value) return { kind: 'picture' as const, value, silent };
  }
  if (name === 'get_weather') {
    const value = bounded(city, 80);
    if (value) return { kind: 'weather' as const, value, silent };
  }
  throw new Error('Invalid screen request.');
}
export function answerRequest(input: unknown) {
  if (!input || typeof input !== 'object') throw new Error('Enter a question.');
  const { question, context, scriptModel } = input as Record<string, unknown>;
  if (!bounded(question, 1500)) throw new Error('Enter a question.');
  return {
    model: selectedModel(SCRIPT_MODELS, scriptModel),
    stream: false,
    messages: [
      {
        role: 'system',
        content:
          direction +
          ` Return plain speech in answer, up to 480 characters. Leave answer empty for silent pictures. In subject give the visual description (up to 600 characters), or an empty string. For weather, set city to the requested city name only, leave the other fields empty, and the forecast will be provided live. Ask for a city if unknown. Otherwise leave city empty.`,
      },
      ...validateContext(context),
      { role: 'user', content: question },
    ],
    response_format: {
      type: 'json_schema',
      json_schema: {
        name: 'conversation',
        strict: true,
        schema: {
          type: 'object',
          additionalProperties: false,
          required: ['answer', 'subject', 'city'],
          properties: {
            answer: { type: 'string', maxLength: 480 },
            subject: { type: 'string', maxLength: 600 },
            city: { type: 'string', maxLength: 80 },
          },
        },
      },
    },
  };
}
export function parseAnswer(input: unknown) {
  if (!input || typeof input !== 'object') throw new Error('Invalid reply.');
  const value = input as Record<string, unknown>;
  const answer = bounded(value.answer, 480),
    subject = bounded(value.subject, 600),
    city = bounded(value.city, 80);
  if (!answer && !subject && !city) throw new Error('Empty reply.');
  return { answer, subject, city };
}
export function pictureRequest(input: unknown) {
  const { subject, imageModel } = input as Record<string, unknown>;
  const description = bounded(subject, 600);
  if (!description) throw new Error('Describe a picture.');
  const model = selectedModel(IMAGE_MODELS, imageModel);
  return {
    model,
    n: 1,
    aspect_ratio: '1:1',
    response_format: 'b64_json',
    ...(model === IMAGE_MODELS[0].value
      ? { resolution: '2K', background: 'transparent' }
      : { quality: 'medium' }),
    prompt: `Draw a single clear, beautifully lit illustration for a conversation. Keep everything in the central 76% of the square, fully visible with generous transparent padding. No frame, background scenery, text, or checkerboard. Use a transparent alpha background if available, otherwise dark navy. Subject: ${JSON.stringify(description)}`,
  };
}
