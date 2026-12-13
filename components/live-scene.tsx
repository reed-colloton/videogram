'use client';
import Image from 'next/image';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  Apple,
  ArrowUp,
  AudioLines,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Glasses,
  Mic,
  MicOff,
  Pause,
  PhoneOff,
  Play,
  RotateCcw,
  Satellite,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  examples,
  exampleArt,
  exampleAudio,
  type ExampleId,
} from '@/lib/examples';
import { localArt, pictureOnly, weatherCity } from '@/lib/intents';
import { startCall } from '@/lib/call';
import { dictate } from '@/lib/dictation';
import { forecast, weatherSummary, type Forecast } from '@/lib/weather';
import type { ConversationMessage } from '@/lib/conversation';
import { parseAnswer } from '@/lib/scene';
import { ForecastView } from './forecast';

const morningKey = 'videogram.morning.city';
const suggestions = [
  { icon: Apple, label: 'Show me an apple', text: 'Show me an apple' },
  {
    icon: Satellite,
    label: 'How GPS works',
    text: 'How does GPS work?',
    sample: 'gps',
  },
  {
    icon: Glasses,
    label: 'Sunglasses',
    text: 'How do sunglasses cut glare?',
    sample: 'sunglasses',
  },
  { icon: CloudSun, label: 'Weather', text: 'What’s the weather?' },
] as const;
type Visual =
  | { kind: 'picture'; url: string; alt: string }
  | { kind: 'weather'; data: Forecast }
  | { kind: 'lesson'; id: ExampleId; index: number };
type Props = {
  connected: boolean | null;
  realtime: boolean;
  scriptModel: string;
  visuals: string;
  voice: string;
  callVoice: string;
  onVideo: (id: ExampleId) => void;
};
async function post(path: string, body: object, signal: AbortSignal) {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const issue = await response.json().catch(() => null);
    throw new Error(issue?.error || 'Please try again.');
  }
  return response;
}
export function LiveScene({
  connected,
  realtime,
  scriptModel,
  visuals,
  voice,
  callVoice,
  onVideo,
}: Props) {
  const [input, setInput] = useState('');
  const [visual, setVisual] = useState<Visual | null>(null);
  const [caption, setCaption] = useState('');
  const [notice, setNotice] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sound, setSound] = useState(true);
  const [micOff, setMicOff] = useState(false);
  const [call, setCall] = useState<'connecting' | 'active' | 'idle'>('idle');
  const [dictating, setDictating] = useState(false);
  const [demoVoice, setDemoVoice] = useState(false);
  const [morning, setMorning] = useState('');
  const [fahrenheit, setFahrenheit] = useState(true);
  const [askCity, setAskCity] = useState(false);
  const city = useRef('');
  const history = useRef<ConversationMessage[]>([]);
  const audio = useRef<HTMLAudioElement | null>(null);
  const turn = useRef<AbortController | null>(null);
  const paint = useRef<AbortController | null>(null);
  const rtc = useRef<ReturnType<typeof startCall> | null>(null);
  const stopDictating = useRef<(() => void) | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const muted = useRef(false);
  const inCall = call !== 'idle';
  const lesson = visual?.kind === 'lesson' ? visual : null;
  const slide = lesson && examples[lesson.id].deck.slides[lesson.index];
  const idle =
    !visual && !waiting && !drawing && !caption && !inCall && !dictating;

  function remember(question: string, reply: string) {
    history.current = [
      ...history.current.slice(-6),
      { role: 'user', content: question.slice(0, 1500) },
      { role: 'assistant', content: reply.slice(0, 900) },
    ];
  }
  function begin() {
    turn.current?.abort();
    paint.current?.abort();
    stopDictating.current?.();
    stopDictating.current = null;
    turn.current = new AbortController();
    setWaiting(false);
    setDrawing(false);
    setFinished(false);
    setPlaying(false);
    setCaption('');
    setNotice('');
    setAskCity(false);
    setDictating(false);
    return turn.current.signal;
  }
  function reset() {
    rtc.current?.close();
    rtc.current = null;
    setCall('idle');
    setMicOff(false);
    begin();
    setVisual(null);
  }
  function play(url: string, signal: AbortSignal, next?: () => void) {
    if (signal.aborted) return;
    const player = new Audio(url);
    audio.current = player;
    player.muted = muted.current;
    player.onplay = () => setPlaying(true);
    player.onpause = () => setPlaying(false);
    player.onended = () => {
      if (!signal.aborted) {
        setPlaying(false);
        next?.();
      }
    };
    signal.addEventListener(
      'abort',
      () => {
        player.onplay = player.onpause = player.onended = null;
        player.pause();
        player.removeAttribute('src');
        player.load();
        if (audio.current === player) audio.current = null;
      },
      { once: true },
    );
    void player.play().catch(() => {
      if (!signal.aborted)
        setNotice('Audio paused. Allow playback and try again.');
    });
  }
  async function speak(text: string, signal: AbortSignal) {
    if (!connected || muted.current || !text || signal.aborted) return;
    try {
      const clip = await (await post('speech', { text, voice }, signal)).blob();
      signal.throwIfAborted();
      const url = URL.createObjectURL(clip);
      signal.addEventListener('abort', () => URL.revokeObjectURL(url), {
        once: true,
      });
      play(url, signal);
    } catch {
      if (!signal.aborted)
        setNotice('Audio is unavailable. You can read the answer here.');
    }
  }
  function chapter(id: ExampleId, index: number) {
    const signal = begin();
    const deck = examples[id].deck;
    const current = deck.slides[index];
    setVisual({ kind: 'lesson', id, index });
    const url = exampleAudio(id, index, current.narration);
    if (url)
      play(url, signal, () => {
        if (index + 1 < deck.slides.length) chapter(id, index + 1);
        else setFinished(true);
      });
  }
  function pauseResume() {
    const player = audio.current;
    if (!lesson || !player) return;
    if (finished) chapter(lesson.id, 0);
    else if (player.paused)
      void player
        .play()
        .catch(() => setNotice('Allow playback and try again.'));
    else player.pause();
  }
  async function picture(subject: string) {
    paint.current?.abort();
    const job = new AbortController();
    paint.current = job;
    const { signal } = job;
    const local = localArt(subject);
    setDrawing(true);
    try {
      let url = local;
      if (!url) {
        if (!connected || visuals === 'simple') {
          setNotice(
            connected
              ? 'Choose an image model in settings to see new pictures.'
              : 'Try “Show me an apple”. New pictures need OpenRouter.',
          );
          setVisual(null);
          return;
        }
        const blob = await (
          await post('slide-image', { subject, imageModel: visuals }, signal)
        ).blob();
        signal.throwIfAborted();
        url = URL.createObjectURL(blob);
        const src = url;
        signal.addEventListener('abort', () => URL.revokeObjectURL(src), {
          once: true,
        });
      }
      const img = new window.Image();
      img.src = url;
      await img.decode();
      signal.throwIfAborted();
      setVisual({ kind: 'picture', url, alt: subject });
    } catch {
      if (!signal.aborted) {
        setVisual(null);
        setNotice('That picture didn’t load. Please try again.');
      }
    } finally {
      if (!signal.aborted) setDrawing(false);
    }
  }
  async function weather(name: string, signal: AbortSignal) {
    setWaiting(true);
    try {
      const data = await forecast(name, signal);
      signal.throwIfAborted();
      city.current = data.city;
      setVisual({ kind: 'weather', data });
      return data;
    } catch (e) {
      if (!signal.aborted) {
        setVisual(null);
        setCaption(
          e instanceof Error && e.message === 'City not found.'
            ? 'I couldn’t find that city. Try a nearby one.'
            : 'I couldn’t reach the forecast. Try again in a moment.',
        );
        setAskCity(true);
      }
      throw e;
    } finally {
      if (!signal.aborted) setWaiting(false);
    }
  }
  async function showWeather(
    name: string,
    question: string,
    signal: AbortSignal,
    silent: boolean,
  ) {
    if (!name) {
      setVisual(null);
      setCaption('Which city?');
      setAskCity(true);
      field.current?.focus();
      return;
    }
    try {
      const data = await weather(name, signal);
      if (signal.aborted) return;
      const summary = weatherSummary(data, fahrenheit);
      remember(question, summary);
      if (!silent) void speak(summary, signal);
    } catch {
      /* The weather view handles unavailable data. */
    }
  }
  const initialize = useEffectEvent(() => {
    let saved = '';
    try {
      saved = localStorage.getItem(morningKey) || '';
    } catch {
      return;
    }
    if (!saved || saved.length > 80) return;
    setMorning(saved);
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12 && !turn.current)
      void showWeather(saved, 'Morning forecast', begin(), true);
  });
  useEffect(() => {
    const frame = requestAnimationFrame(() => initialize());
    function shutdown() {
      turn.current?.abort();
      paint.current?.abort();
      rtc.current?.close();
      stopDictating.current?.();
    }
    window.addEventListener('pagehide', shutdown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pagehide', shutdown);
      shutdown();
    };
  }, []);
  async function onWeather(name: string) {
    const data = await weather(name, turn.current!.signal);
    return {
      ...data,
      units: 'Celsius',
      summary: weatherSummary(data, fahrenheit),
    };
  }
  function start() {
    if (!realtime) {
      setDemoVoice(true);
      return;
    }
    begin();
    if (lesson) setVisual(null);
    setCall('connecting');
    try {
      rtc.current = startCall(callVoice, history.current, {
        ready: () => setCall('active'),
        interrupt: () => {
          begin();
        },
        transcript: (text) => setCaption(text),
        picture,
        weather: (name) => onWeather(name),
        disconnected: (reason) => {
          reset();
          setNotice(reason);
        },
      });
      rtc.current.muteOutput(muted.current);
    } catch {
      reset();
      setNotice(
        'Open this page in a browser with microphone and WebRTC support.',
      );
    }
  }
  function listen() {
    setDemoVoice(false);
    begin();
    setVisual(null);
    setDictating(true);
    try {
      stopDictating.current = dictate((text) => {
        setDictating(false);
        if (text) void ask(text);
        else
          setNotice(
            'I couldn’t hear you. Check microphone access or try typing.',
          );
      });
    } catch (e) {
      setDictating(false);
      setNotice((e as Error).message);
    }
  }
  async function ask(raw: string, sample?: ExampleId) {
    const text = raw.trim().slice(0, 1500);
    if (!text || call === 'connecting') return;
    setInput('');
    const forecastName = weatherCity(text);
    const subject = pictureOnly(text);
    if (rtc.current) {
      const silent = Boolean(
        subject &&
        forecastName === undefined &&
        !/^(?:it|that|another|them)\b/i.test(subject),
      );
      rtc.current.text(text, silent);
      if (silent && subject) await picture(subject);
      return;
    }
    if (
      lesson &&
      /^(?:next|previous|back|again|replay)(?: slide)?[.!]?$/i.test(text)
    ) {
      const i = /^next/i.test(text)
        ? lesson.index + 1
        : /^(?:previous|back)/i.test(text)
          ? lesson.index - 1
          : 0;
      chapter(
        lesson.id,
        Math.max(0, Math.min(i, examples[lesson.id].deck.slides.length - 1)),
      );
      return;
    }
    if (lesson && /^(pause|resume|play|stop)[.!]?$/i.test(text)) {
      if (playing === /^(pause|stop)/i.test(text)) pauseResume();
      return;
    }
    const signal = begin();
    if (lesson) setVisual(null);
    const demo =
      sample ||
      (!connected &&
        (/\bgps\b/i.test(text)
          ? 'gps'
          : /\b(?:sunglasses|polarized lenses|glare)\b/i.test(text)
            ? 'sunglasses'
            : null));
    if (forecastName !== undefined) {
      await showWeather(
        forecastName || city.current || morning,
        text,
        signal,
        Boolean(subject),
      );
      return;
    }
    if (
      (subject && !/^(?:it|that|another|them)\b/i.test(subject)) ||
      /^(?:an? )?apple[.!]?$/i.test(text)
    ) {
      const description = subject || 'apple';
      remember(text, 'Picture of ' + description);
      await picture(description);
      return;
    }
    if (demo) {
      remember(text, examples[demo].deck.slides.map((s) => s.body).join(' '));
      chapter(demo, 0);
      return;
    }
    if (
      askCity ||
      (visual?.kind === 'weather' &&
        /^(?:and |what about |how about |in )/i.test(text))
    ) {
      await showWeather(
        text
          .replace(/^(?:and |what about |how about |in )/i, '')
          .replace(/[?!.]+$/, ''),
        text,
        signal,
        false,
      );
      return;
    }
    if (!connected) {
      setVisual(null);
      setCaption('Try an apple, GPS, sunglasses or the weather.');
      setNotice('Connect OpenRouter for more topics.');
      return;
    }
    setWaiting(true);
    try {
      const response = await post(
        'answer',
        { question: text, context: history.current, scriptModel },
        signal,
      );
      const reply = parseAnswer(await response.json());
      signal.throwIfAborted();
      if (reply.city) {
        await showWeather(reply.city, text, signal, Boolean(subject));
        return;
      }
      remember(text, reply.answer || 'Picture of ' + reply.subject);
      setWaiting(false);
      setCaption(reply.answer);
      if (reply.answer && !subject) void speak(reply.answer, signal);
      if (reply.subject && (visuals !== 'simple' || !reply.answer))
        void picture(reply.subject);
      else setVisual(null);
    } catch (e) {
      if (!signal.aborted) {
        setWaiting(false);
        setVisual(null);
        setNotice((e as Error).message);
      }
    }
  }

  function pin(name: string) {
    const value = name === morning ? '' : name;
    try {
      if (value) localStorage.setItem(morningKey, value);
      else localStorage.removeItem(morningKey);
      setMorning(value);
    } catch {
      setNotice('Browser storage is unavailable.');
    }
  }
  function toggleSound() {
    muted.current = sound;
    setSound(!sound);
    rtc.current?.muteOutput(sound);
    if (audio.current) audio.current.muted = sound;
  }
  const showOrb = !visual && !caption;
  return (
    <section className="live-scene" aria-label="Conversation">
      <div className={'safe-stage' + (idle ? ' resting' : '')}>
        <div className="scene-content" aria-live="polite">
          {showOrb && (
            <div
              className={
                'voice-light' +
                (inCall || waiting || drawing || dictating ? ' awake' : '')
              }
              aria-hidden="true"
            >
              <i />
              <i />
              <i />
            </div>
          )}
          {idle && (
            <h1>
              What’s on your <em>mind?</em>
            </h1>
          )}
          {showOrb && !idle && (
            <h2>
              {dictating
                ? 'Listening…'
                : waiting || drawing
                  ? '…'
                  : call === 'connecting'
                    ? 'Connecting…'
                    : micOff
                      ? 'Mic muted'
                      : 'I’m listening'}
            </h2>
          )}
          {visual?.kind === 'picture' && (
            <div className="picture-stage" key={visual.url}>
              <Image
                className={
                  !visual.url.endsWith('apple.webp') ? 'soft-image' : ''
                }
                src={visual.url}
                alt={visual.alt}
                width={1024}
                height={1024}
                unoptimized
              />
            </div>
          )}
          {lesson && slide && (
            <div className="live-chapter" key={lesson.id + lesson.index}>
              <div className="chapter-art">
                <Image
                  width={960}
                  height={800}
                  className="soft-image"
                  src={exampleArt(lesson.id, lesson.index)!}
                  alt={slide.title}
                  unoptimized
                />
              </div>
              <div className="chapter-words">
                <h2>{slide.title}</h2>
                <p>{slide.body}</p>
                <div className="chapter-tools">
                  <button
                    aria-label="Previous slide"
                    disabled={lesson.index === 0}
                    onClick={() => chapter(lesson.id, lesson.index - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    aria-label={
                      finished ? 'Replay' : playing ? 'Pause' : 'Play'
                    }
                    onClick={pauseResume}
                  >
                    {finished ? (
                      <RotateCcw />
                    ) : playing ? (
                      <Pause fill="currentColor" />
                    ) : (
                      <Play fill="currentColor" />
                    )}
                  </button>
                  <button
                    aria-label="Next slide"
                    disabled={
                      lesson.index ===
                      examples[lesson.id].deck.slides.length - 1
                    }
                    onClick={() => chapter(lesson.id, lesson.index + 1)}
                  >
                    <ChevronRight />
                  </button>
                  <button
                    className="open-video"
                    onClick={() => onVideo(lesson.id)}
                  >
                    Full video
                  </button>
                </div>
              </div>
            </div>
          )}
          {visual?.kind === 'weather' && (
            <ForecastView
              data={visual.data}
              fahrenheit={fahrenheit}
              toggle={() => setFahrenheit(!fahrenheit)}
              morning={morning === visual.data.city}
              pin={() => pin(visual.data.city)}
            />
          )}
          {caption && (
            <p className={'live-caption' + (visual ? ' with-visual' : '')}>
              {caption.length > 480 ? '…' + caption.slice(-320) : caption}
            </p>
          )}
        </div>
      </div>
      <div className="live-dock">
        {notice && <output className="scene-notice">{notice}</output>}
        {!inCall && !dictating && (idle || !connected) && (
          <div className="prompts">
            {suggestions.map((item) => (
              <button
                key={item.label}
                onClick={() =>
                  void ask(
                    item.text,
                    'sample' in item ? item.sample : undefined,
                  )
                }
              >
                <item.icon />
                {item.label}
              </button>
            ))}
          </div>
        )}
        <form
          className="live-input"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(input);
          }}
        >
          <button
            type="button"
            className="sound-button"
            aria-label={sound ? 'Mute sound' : 'Enable sound'}
            title={sound ? 'Mute sound' : 'Enable sound'}
            onClick={toggleSound}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <input
            ref={field}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1500}
            autoComplete="off"
            aria-label="Message"
            placeholder={
              askCity
                ? 'Enter a city…'
                : idle
                  ? 'Ask anything…'
                  : inCall
                    ? 'Type or talk…'
                    : 'Ask a follow-up…'
            }
          />
          {input.trim() && (
            <button
              type="submit"
              className="live-send"
              aria-label="Send message"
              disabled={call === 'connecting'}
            >
              <ArrowUp />
            </button>
          )}
          {call === 'active' && (
            <button
              className="mute-mic"
              type="button"
              aria-label={micOff ? 'Unmute microphone' : 'Mute microphone'}
              onClick={() => {
                rtc.current?.muteInput(!micOff);
                setMicOff(!micOff);
              }}
            >
              {micOff ? <MicOff /> : <Mic />}
            </button>
          )}
          {inCall ? (
            <button
              type="button"
              className="end-call"
              onClick={reset}
              aria-label="End call"
            >
              <PhoneOff />
            </button>
          ) : dictating || waiting || drawing ? (
            <button
              type="button"
              className="cancel-answer"
              onClick={reset}
              aria-label="Stop"
            >
              <X />
            </button>
          ) : (
            !input.trim() && (
              <button type="button" className="call-button" onClick={start}>
                <AudioLines />
                {realtime ? 'Start call' : 'Try voice'}
              </button>
            )
          )}
        </form>
      </div>
      <Dialog open={demoVoice} onOpenChange={setDemoVoice}>
        <DialogContent className="help-dialog">
          <DialogTitle>Try voice input</DialogTitle>
          <DialogDescription>
            Ask one question at a time. Your browser may send speech to its
            recognition service. Try “How does GPS work?” or “Show me an apple.”
          </DialogDescription>
          <p>
            For a continuous two-way call, set <code>OPENAI_API_KEY</code> on
            the server. Live calls send microphone audio to OpenAI.
          </p>
          <button className="primary-button" onClick={listen}>
            Use microphone
          </button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
