import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startCall } from '../lib/call.ts';

// Drive the actual channel handlers with the event sequence from a WebRTC peer.
void test('duplex audio, visual-only turns, weather callbacks, interruption and teardown', async (t) => {
  const sent: { type: string; item?: { output?: string } }[] = [];
  const channel = {
    readyState: 'open',
    send: (message: string) => sent.push(JSON.parse(message)),
    close() {
      this.readyState = 'closed';
    },
  };
  const track = { enabled: true, stop: t.mock.fn() };
  const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
  const peer = {
    createDataChannel: () => channel,
    addTrack: t.mock.fn(),
    close: t.mock.fn(),
    createOffer: async () => ({ sdp: 'test-offer' }),
    setLocalDescription: async () => {},
    setRemoteDescription: async () => {},
  };
  const speaker = { pause: t.mock.fn(), play: async () => {}, muted: false };
  function replace(obj: object, key: string, value: unknown) {
    const original = Object.getOwnPropertyDescriptor(obj, key);
    Object.defineProperty(obj, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(obj, key, original);
      else Reflect.deleteProperty(obj, key);
    });
  }
  replace(globalThis, 'RTCPeerConnection', function () {
    return peer;
  });
  replace(globalThis, 'Audio', function () {
    return speaker;
  });
  replace(navigator, 'mediaDevices', { getUserMedia: async () => stream });
  t.mock.method(globalThis, 'fetch', async () => new Response('test-answer'));
  const ready = t.mock.fn(),
    interrupt = t.mock.fn(),
    picture = t.mock.fn(async () => {}),
    transcript = t.mock.fn();
  const deferred = Promise.withResolvers<string>();
  const call = startCall('marin', [], {
    ready,
    interrupt,
    transcript,
    picture,
    weather: async () => deferred.promise,
    disconnected: (reason) => assert.fail(reason),
  });
  await new Promise<void>((r) => setImmediate(r));
  const events = channel as unknown as {
    onopen: () => void;
    onmessage: (e: { data: string }) => void;
  };
  events.onopen();
  assert.equal(ready.mock.callCount(), 1);
  assert.equal(peer.addTrack.mock.callCount(), 1);
  const emit = (type: string, data: object = {}) =>
    events.onmessage({ data: JSON.stringify({ type, ...data }) });
  const created = (id: string) =>
    emit('response.created', { response: { id } });
  const done = (id: string) =>
    emit('response.done', { response: { id, status: 'completed' } });
  const tool = (id: string, name: string, args: object) =>
    emit('response.function_call_arguments.done', {
      name,
      call_id: id,
      response_id: id,
      arguments: JSON.stringify(args),
    });
  created('1');
  tool('1', 'show_visual', { subject: 'apple', silent: true });
  done('1');
  assert.equal(picture.mock.callCount(), 1);
  assert.equal(speaker.muted, true);
  assert.deepEqual(
    sent.map((e) => e.type),
    ['conversation.item.create'],
  );
  emit('input_audio_buffer.speech_started');
  assert.equal(speaker.muted, false);
  created('2');
  tool('2', 'get_weather', { city: 'Tokyo', silent: false });
  done('2');
  emit('input_audio_buffer.speech_started');
  created('3');
  deferred.resolve('sunny');
  await new Promise<void>((r) => setImmediate(r));
  assert.deepEqual(
    sent.map((e) => e.type),
    ['conversation.item.create', 'conversation.item.create'],
  );
  assert.match(sent[1].item!.output!, /cancelled/);
  emit('response.output_audio_transcript.delta', {
    response_id: '2',
    delta: 'stale',
  });
  emit('response.output_audio_transcript.delta', {
    response_id: '3',
    delta: 'current',
  });
  assert.equal(transcript.mock.callCount(), 2);
  emit('output_audio_buffer.started');
  assert.equal(track.enabled, true);
  call.text('Show me an apple', true);
  assert.deepEqual(
    sent.slice(-3).map((e) => e.type),
    [
      'response.cancel',
      'output_audio_buffer.clear',
      'conversation.item.create',
    ],
  );
  created('4');
  tool('4', 'get_weather', { city: 'Tokyo', silent: false });
  await new Promise<void>((r) => setImmediate(r));
  assert.equal(sent.at(-1)?.type, 'conversation.item.create');
  done('4');
  assert.equal(sent.at(-1)?.type, 'response.create');
  call.muteInput(true);
  assert.equal(track.enabled, false);
  call.close();
  call.close();
  assert.equal(track.stop.mock.callCount(), 1);
  assert.equal(peer.close.mock.callCount(), 1);
  assert.equal(channel.readyState, 'closed');
});
