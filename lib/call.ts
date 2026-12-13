import { toolAction } from './scene.ts';
import type { ConversationMessage } from './conversation';

type Handlers = {
  ready: () => void;
  interrupt: () => void;
  transcript: (text: string) => void;
  picture: (subject: string) => Promise<void>;
  weather: (city: string) => Promise<unknown>;
  disconnected: (reason: string) => void;
};
// The peer carries both directions of audio. Only control messages go through
// this channel. A new turn invalidates pending callbacks from earlier tools.
export function startCall(
  voice: string,
  context: ConversationMessage[],
  handlers: Handlers,
) {
  const peer = new RTCPeerConnection();
  const channel = peer.createDataChannel('oai-events');
  const speaker = new Audio();
  const connection = new AbortController();
  const { signal } = connection;
  let input: MediaStream | undefined;
  let turn = 0;
  let responseId = '';
  let transcript = '';
  let speaking = false;
  let resume = false;
  let muted = false;
  let silentTurn = false;
  const timeout = setTimeout(
    () => close('The call timed out. Check your microphone and try again.'),
    30000,
  );
  function close(reason?: string) {
    if (signal.aborted) return;
    connection.abort();
    clearTimeout(timeout);
    input?.getTracks().forEach((t) => t.stop());
    speaker.pause();
    speaker.srcObject = null;
    channel.close();
    peer.close();
    if (reason) handlers.disconnected(reason);
  }
  function send(event: object) {
    if (channel.readyState === 'open' && !signal.aborted)
      channel.send(JSON.stringify(event));
  }
  function interrupt() {
    turn++;
    resume = false;
    responseId = '';
    transcript = '';
    silentTurn = false;
    speaker.muted = muted;
    handlers.interrupt();
  }
  function continueWhenReady() {
    if (!responseId && resume) {
      resume = false;
      send({ type: 'response.create' });
    }
  }
  async function tool(event: {
    name: string;
    arguments: string;
    call_id: string;
  }) {
    const id = turn;
    let silent = true;
    let output: unknown;
    try {
      const action = toolAction(event.name, event.arguments);
      silent = action.silent;
      if (silent) {
        silentTurn = true;
        speaker.muted = true;
        handlers.transcript('');
      }
      if (action.kind === 'weather')
        output = await handlers.weather(action.value);
      else {
        // Acknowledge immediately. Rendering can finish independently of speech.
        void handlers.picture(action.value).catch(() => {});
        output = { accepted: true };
      }
    } catch {
      output = { error: 'Unavailable. Do not invent a result.' };
    }
    if (signal.aborted) return;
    send({
      type: 'conversation.item.create',
      item: {
        type: 'function_call_output',
        call_id: event.call_id,
        output: JSON.stringify(id === turn ? output : { cancelled: true }),
      },
    });
    if (id !== turn || silent) return;
    resume = true;
    continueWhenReady();
  }
  function message(event: MessageEvent) {
    if (signal.aborted) return;
    let data;
    try {
      data = JSON.parse(event.data);
    } catch {
      return;
    }
    if (!data) return;
    if (data.type === 'input_audio_buffer.speech_started') interrupt();
    if (data.type === 'response.created') {
      responseId = data.response.id;
      transcript = '';
    }
    if (data.type === 'output_audio_buffer.started') speaking = true;
    if (
      data.type === 'output_audio_buffer.stopped' ||
      data.type === 'output_audio_buffer.cleared'
    )
      speaking = false;
    if (
      data.type === 'error' &&
      ![
        'response_cancel_not_active',
        'conversation_already_has_active_response',
      ].includes(data.error?.code)
    ) {
      close('Voice paused unexpectedly. Please reconnect.');
      return;
    }
    if (!responseId) return;
    if (data.type === 'response.done' && data.response.id === responseId) {
      responseId = '';
      if (data.response.status === 'failed')
        return close('Voice couldn’t answer. Please reconnect.');
      if (transcript || data.response.status !== 'completed') resume = false;
      continueWhenReady();
    } else if (data.response_id === responseId) {
      if (
        !silentTurn &&
        data.type === 'response.output_audio_transcript.delta'
      ) {
        transcript += data.delta;
        handlers.transcript(transcript);
      }
      if (data.type === 'response.function_call_arguments.done' && data.call_id)
        void tool(data);
    }
  }
  function addText(text: string) {
    send({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{ type: 'input_text', text }],
      },
    });
  }
  channel.onmessage = message;
  channel.onopen = () => {
    if (signal.aborted) return;
    clearTimeout(timeout);
    for (const { role, content } of context) {
      send({
        type: 'conversation.item.create',
        item: {
          type: 'message',
          role,
          content: [
            {
              type: role === 'user' ? 'input_text' : 'output_text',
              text: content,
            },
          ],
        },
      });
    }
    handlers.ready();
  };
  channel.onclose = () => close('Call ended.');
  peer.onconnectionstatechange = () => {
    if (['failed', 'disconnected', 'closed'].includes(peer.connectionState))
      close('Call disconnected.');
  };
  peer.ontrack = (event) => {
    if (signal.aborted) return;
    speaker.srcObject = event.streams[0] ?? new MediaStream([event.track]);
    speaker.muted = muted;
    void speaker
      .play()
      .catch(() => close('Allow audio playback and start the call again.'));
  };
  async function connect() {
    input = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    if (signal.aborted) {
      input.getTracks().forEach((t) => t.stop());
      return;
    }
    peer.addTrack(input.getAudioTracks()[0], input);
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    const result = await fetch('/api/realtime', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sdp: offer.sdp, voice }),
      signal,
    });
    if (!result.ok) throw new Error();
    await peer.setRemoteDescription({
      type: 'answer',
      sdp: await result.text(),
    });
  }
  void connect().catch(() =>
    close(
      input
        ? 'Couldn’t connect. Try the call again.'
        : 'Allow microphone access to talk, or type a message.',
    ),
  );
  return {
    close,
    muteInput(value: boolean) {
      input?.getAudioTracks().forEach((t) => {
        t.enabled = !value;
      });
    },
    muteOutput(value: boolean) {
      muted = value;
      speaker.muted = value || silentTurn;
    },
    text(text: string, silent = false) {
      if (responseId) send({ type: 'response.cancel' });
      if (speaking) send({ type: 'output_audio_buffer.clear' });
      interrupt();
      addText(text);
      if (!silent) send({ type: 'response.create' });
    },
  };
}
