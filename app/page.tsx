'use client';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  AudioLines,
  ChevronDown,
  CircleHelp,
  LoaderCircle,
  Layers,
  Plus,
  Play,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { VideoReply } from '@/components/video-reply';
import { formatTime, type Deck, type Slide } from '@/lib/deck';
import { examples, exampleIds, type ExampleId } from '@/lib/examples';
import { ChatLibrary } from '@/components/chat-library';
import { getNarration } from '@/lib/media';
import { validateDeck, validateGeneration } from '@/lib/validation';
import { conversationContext } from '@/lib/conversation';
import { DEFAULT_VOICE, VOICE_OPTIONS } from '@/lib/voices';
import { generateSlideImages } from '@/lib/image-loading';
import { visibleSlideChanged } from '@/lib/slide-images';
import type { ChatTurn } from '@/lib/chat';

function Choice({
  label,
  value,
  onChange,
  items,
  icon,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v)} items={items}>
      <SelectTrigger
        aria-label={label}
        className={icon ? 'toolbar-choice' : 'choice'}
      >
        {icon}
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        className="choice-menu"
        align="start"
        alignItemWithTrigger={false}
      >
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function Home() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const turnsRef = useRef<ChatTurn[]>([]);
  const [question, setQuestion] = useState('');
  const [count, setCount] = useState('4');
  const [voice, setVoice] = useState<string>(DEFAULT_VOICE);
  const [audience, setAudience] = useState('curious');
  const [visuals, setVisuals] = useState('illustrated');
  const [chatVersion, setChatVersion] = useState(0);
  const [autoPlayId, setAutoPlayId] = useState<string | null>(null);
  const [settings, setSettings] = useState(false);
  const [help, setHelp] = useState(false);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [atBottom, setAtBottom] = useState(true);
  const job = useRef<{ id: string; controller: AbortController } | null>(null);
  const exporting = useRef<string | null>(null);
  const urls = useRef(new Set<string>());
  const viewport = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const locked = Boolean(busyId || exportingId);
  const replace = useCallback((next: ChatTurn[]) => {
    turnsRef.current = next;
    setTurns(next);
  }, []);
  const update = useCallback((id: string, patch: Partial<ChatTurn>) => {
    const next = turnsRef.current.map((turn) =>
      turn.id === id ? { ...turn, ...patch } : turn,
    );
    turnsRef.current = next;
    setTurns(next);
  }, []);
  const release = useCallback(() => {
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current.clear();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/status', { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => setConnected((d as { connected: boolean }).connected))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(
    () => () => {
      job.current?.controller.abort();
      release();
    },
    [release],
  );
  const scrollDown = useCallback(() => {
    const element = viewport.current;
    if (element)
      element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' });
    setAtBottom(true);
  }, []);
  useEffect(() => {
    if (turns.length && atBottom) {
      const frame = requestAnimationFrame(() =>
        viewport.current?.scrollTo({
          top: viewport.current.scrollHeight,
          behavior: 'smooth',
        }),
      );
      return () => cancelAnimationFrame(frame);
    }
  }, [turns, atBottom]);
  useEffect(() => {
    const element = textarea.current;
    if (element) {
      element.style.height = 'auto';
      element.style.height = `${Math.min(element.scrollHeight, 160)}px`;
    }
  }, [question, turns.length]);

  const runTurn = useCallback(
    async (turn: ChatTurn, previous?: { deck: Deck; clips: Blob[] }) => {
      if (job.current || exporting.current)
        throw new Error('Please wait for the current video.');
      const controller = new AbortController();
      job.current = { id: turn.id, controller };
      setBusyId(turn.id);
      setPlayingId(null);
      update(turn.id, {
        error: undefined,
        status: turn.deck ? 'images' : 'thinking',
        phase: 'Thinking about your question…',
      });
      try {
        let deck = turn.deck;
        if (!deck) {
          const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question: turn.question,
              count: turn.count,
              audience: turn.audience,
              context: turn.context,
            }),
            signal: controller.signal,
          });
          const result = (await response.json()) as Deck & { error?: string };
          if (!response.ok)
            throw new Error(
              result.error || 'Your answer could not be created.',
            );
          controller.signal.throwIfAborted();
          deck = result;
          update(turn.id, { deck });
          setConnected(true);
        }
        const working: Deck = { ...deck, slides: [...deck.slides] };
        if (!turn.sample && !turn.simple) {
          update(turn.id, { status: 'images', phase: 'Creating the visuals…' });
          const failures = await generateSlideImages(
            working,
            controller.signal,
            (index, url) => {
              if (controller.signal.aborted) {
                URL.revokeObjectURL(url);
                return;
              }
              urls.current.add(url);
              working.slides[index] = {
                ...working.slides[index],
                imageUrl: url,
              };
              update(turn.id, {
                deck: { ...working, slides: [...working.slides] },
              });
            },
            (done) =>
              update(turn.id, {
                phase: `Creating the visuals · ${done} of ${working.slides.length}`,
              }),
          );
          if (failures.length)
            throw new Error(
              `${failures.length} visual${failures.length === 1 ? '' : 's'} could not finish. ${failures[0].message}`,
            );
        }
        update(turn.id, { status: 'audio', phase: 'Adding the voice…' });
        const clips = await getNarration(
          working,
          turn.voice,
          turn.sample,
          controller.signal,
          (done) =>
            update(turn.id, {
              phase: `Adding the voice · ${done} of ${working.slides.length}`,
            }),
          previous,
        );
        controller.signal.throwIfAborted();
        update(turn.id, { deck: working, clips, status: 'ready', phase: '' });
        return {
          title: working.title,
          slideCount: working.slides.length,
          status: 'video_reply_ready',
        };
      } catch (e) {
        update(turn.id, {
          status: controller.signal.aborted ? 'cancelled' : 'error',
          phase: '',
          error: controller.signal.aborted
            ? 'Response stopped. You can continue from here.'
            : e instanceof Error
              ? e.message
              : 'Something went wrong. Please try again.',
        });
        return { status: controller.signal.aborted ? 'cancelled' : 'error' };
      } finally {
        if (job.current?.controller === controller) {
          job.current = null;
          setBusyId(null);
        }
      }
    },
    [update],
  );

  const send = useCallback(
    async (
      input: { question: string; count: number; audience: string },
      example?: ExampleId,
    ) => {
      const valid = validateGeneration(input);
      if (job.current || exporting.current)
        throw new Error('Please wait for the current video.');
      const turn: ChatTurn = {
        id: crypto.randomUUID(),
        ...valid,
        voice,
        context: conversationContext(turnsRef.current),
        status: 'thinking',
        phase: 'Thinking about your question…',
        simple: visuals === 'simple',
        ...(example
          ? {
              deck: examples[example].deck,
              sample: example,
              count: examples[example].deck.slides.length,
            }
          : {}),
      };
      replace([...turnsRef.current, turn]);
      if (example) setAutoPlayId(turn.id);
      setQuestion('');
      setError('');
      setAtBottom(true);
      return runTurn(turn);
    },
    [voice, visuals, replace, runTurn],
  );
  const actions = useRef({ send });
  useEffect(() => {
    actions.current = { send };
  }, [send]);
  useEffect(() => {
    type Registry = {
      registerTool: (
        tool: object,
        options: { signal: AbortSignal },
      ) => void | Promise<void>;
    };
    const registry = (document as Document & { modelContext?: Registry })
      .modelContext;
    if (!registry) return;
    const controller = new AbortController();
    try {
      void Promise.resolve(
        registry.registerTool(
          {
            name: 'ask_videogram',
            title: 'Ask Videogram',
            description:
              'Send a message in the current conversation and wait for a narrated video reply. Earlier completed replies provide context for follow-up questions. Requires the site AI connection.',
            inputSchema: {
              type: 'object',
              properties: {
                question: { type: 'string', minLength: 1, maxLength: 1500 },
                count: { type: 'integer', minimum: 2, maximum: 10 },
                audience: {
                  type: 'string',
                  enum: ['curious', 'kids', 'advanced'],
                },
              },
              required: ['question', 'count', 'audience'],
              additionalProperties: false,
            },
            annotations: { readOnlyHint: false },
            execute: (input: unknown) =>
              actions.current.send(validateGeneration(input)),
          },
          { signal: controller.signal },
        ),
      ).catch(() => {});
    } catch {}
    return () => controller.abort();
  }, []);
  function submit(text = question, example?: ExampleId) {
    if (connected === false && !example) {
      setHelp(true);
      return;
    }
    void send(
      { question: text, count: Number(count), audience },
      example,
    ).catch((e) =>
      setError(e instanceof Error ? e.message : 'Please try again.'),
    );
  }
  function showChat(next: ChatTurn[], images: string[]) {
    if (job.current || exporting.current) {
      images.forEach((url) => URL.revokeObjectURL(url));
      return;
    }
    setAutoPlayId(null);
    setChatVersion((v) => v + 1);
    setPlayingId(null);
    replace(next);
    release();
    images.forEach((url) => urls.current.add(url));
    setQuestion('');
    setError('');
    setAtBottom(true);
    if (!next.length) textarea.current?.focus();
  }
  function revise(id: string, index: number, slide: Slide, redesign = false) {
    if (job.current || exporting.current) return;
    const turn = turnsRef.current.find((t) => t.id === id);
    if (!turn?.deck) return;
    validateDeck(
      {
        ...turn.deck,
        slides: turn.deck.slides.map((s, i) => (i === index ? slide : s)),
      },
      turn.deck.slides.length,
    );
    if (!turn.sample && !turn.simple && !slide.visualBrief?.trim())
      throw new Error('Add a visual direction before updating this reply.');
    const previous = turn.deck.slides[index];
    let next = slide;
    if (!turn.sample && (redesign || visibleSlideChanged(previous, slide))) {
      if (previous.imageUrl) {
        URL.revokeObjectURL(previous.imageUrl);
        urls.current.delete(previous.imageUrl);
      }
      next = { ...slide, imageUrl: undefined };
    }
    const changed = {
      ...turn,
      clips: undefined,
      deck: {
        ...turn.deck,
        slides: turn.deck.slides.map((s, i) => (i === index ? next : s)),
      },
    };
    update(id, changed);
    void runTurn(
      changed,
      turn.clips ? { deck: turn.deck, clips: turn.clips } : undefined,
    );
  }
  const composer = (
    <div className="composer-dock">
      {!atBottom && turns.length > 0 && (
        <button
          className="jump-latest"
          onClick={scrollDown}
          aria-label="Jump to latest message"
        >
          <ChevronDown size={19} />
        </button>
      )}
      {error && (
        <div className="composer-error" role="alert">
          {error}
          <button aria-label="Dismiss error" onClick={() => setError('')}>
            <X size={16} />
          </button>
        </div>
      )}
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          ref={textarea}
          rows={1}
          aria-label="Message Videogram"
          value={question}
          maxLength={1500}
          placeholder={
            turns.length ? 'Ask a follow-up…' : 'Ask a question about anything…'
          }
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              if (!locked && question.trim()) submit();
            }
          }}
        />
        <div className="composer-toolbar">
          <Choice
            label="Slide count"
            icon={<Layers size={16} />}
            value={count}
            onChange={setCount}
            items={Array.from({ length: 9 }, (_, i) => ({
              value: String(i + 2),
              label: `${i + 2} slides`,
            }))}
          />
          <Choice
            label="Narrator"
            value={voice}
            icon={<AudioLines size={17} />}
            onChange={setVoice}
            items={VOICE_OPTIONS.map((v) => ({
              ...v,
              label: v.label.split(' · ')[0],
            }))}
          />
          <button
            type="button"
            className="settings-button"
            aria-label="Video settings"
            title="Video settings"
            onClick={() => setSettings(true)}
          >
            <SlidersHorizontal size={17} />
            <span>Settings</span>
            {(audience !== 'curious' || visuals !== 'illustrated') && <i />}
          </button>
          {busyId ? (
            <button
              type="button"
              className="send-button stop-button"
              aria-label="Stop response"
              onClick={() => job.current?.controller.abort()}
            >
              <Square size={15} fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              className="send-button"
              disabled={locked || !question.trim()}
              aria-label="Send message"
            >
              {exportingId ? (
                <LoaderCircle size={20} className="spinning" />
              ) : (
                <ArrowUp size={21} />
              )}
            </button>
          )}
        </div>
      </form>
      {turns.length > 0 && (
        <p className="composer-footnote">
          AI can make mistakes. Save your chat before leaving.
        </p>
      )}
    </div>
  );
  return (
    <div className="chat-app">
      <header className="chat-header">
        <button
          className="brand"
          aria-label="Videogram home"
          disabled={locked}
          onClick={() => showChat([], [])}
        >
          <Image unoptimized src="/favicon.svg" width={36} height={36} alt="" />
          Videogram
        </button>
        <div className="header-actions">
          <ChatLibrary locked={locked} turns={turns} onOpen={showChat} />
          {turns.length > 0 && (
            <button
              className="text-button new-chat"
              aria-label="New chat"
              disabled={locked}
              onClick={() => showChat([], [])}
            >
              <Plus size={18} />
              <span>New chat</span>
            </button>
          )}
          <button
            className="icon-button help-button"
            aria-label="About Videogram"
            onClick={() => setHelp(true)}
          >
            <CircleHelp size={20} />
          </button>
        </div>
      </header>
      <main
        className="conversation-scroll"
        ref={viewport}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 100);
        }}
      >
        {!turns.length ? (
          <section className="chat-welcome" aria-label="Start a conversation">
            <div className="welcome-intro">
              <h1>
                What are you{' '}
                <em>
                  curious
                  <svg viewBox="0 0 148 12" aria-hidden="true">
                    <path d="M3 9 Q58 -2 145 5 Q81 2 25 11" />
                  </svg>
                </em>{' '}
                about?
              </h1>
              <p>Ask a question and get a short, narrated video.</p>
            </div>
            {composer}
            <section className="examples" aria-labelledby="examples-heading">
              <h2 id="examples-heading">Watch an example</h2>
              <div className="example-list">
                {exampleIds.map((id) => {
                  const { deck, topic, seconds } = examples[id];
                  return (
                    <button
                      key={id}
                      className="example-card"
                      aria-label={`Watch example: ${deck.title}`}
                      onClick={() => submit(deck.title, id)}
                    >
                      <span className="cover">
                        <Image
                          unoptimized
                          src={`/demo/${id}.webp`}
                          alt=""
                          width={960}
                          height={540}
                        />
                        <span className="cover-play">
                          <Play size={14} fill="currentColor" />
                        </span>
                        <span className="duration">{formatTime(seconds)}</span>
                      </span>
                      <span className="example-text">
                        <strong>{deck.title}</strong>
                        <span>
                          {topic} · {deck.slides.length} slides
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
            {connected === false && (
              <button className="demo-note" onClick={() => setHelp(true)}>
                Demo mode <span>Connect OpenRouter</span>
              </button>
            )}
          </section>
        ) : (
          <div
            className="conversation"
            key={chatVersion}
            aria-label="Conversation"
          >
            {turns.map((turn) => (
              <section
                key={turn.id}
                className="exchange"
                aria-label="Conversation turn"
              >
                <div className="user-message">
                  <span className="sr-only">You: </span>
                  {turn.question}
                </div>
                <div className="assistant-message">
                  <div className="assistant-label">
                    <span className="assistant-mark">
                      <Play size={11} fill="currentColor" />
                    </span>
                    Videogram
                    {turn.sample && (
                      <span className="example-tag">Example</span>
                    )}
                  </div>
                  <VideoReply
                    key={turn.status}
                    turn={turn}
                    autoPlay={turn.id === autoPlayId}
                    onStarted={() => setAutoPlayId(null)}
                    connected={connected}
                    onSimple={() => {
                      const changed = { ...turn, simple: true };
                      update(turn.id, changed);
                      void runTurn(changed);
                    }}
                    locked={locked}
                    playingId={playingId}
                    onPlaying={setPlayingId}
                    onExporting={(active) => {
                      exporting.current = active ? turn.id : null;
                      setExportingId(active ? turn.id : null);
                    }}
                    onRetry={() => {
                      const latest = turnsRef.current.find(
                        (t) => t.id === turn.id,
                      );
                      if (latest) void runTurn(latest);
                    }}
                    onCancel={() =>
                      job.current?.id === turn.id &&
                      job.current.controller.abort()
                    }
                    onEdit={(index, slide, redesign) =>
                      revise(turn.id, index, slide, redesign)
                    }
                  />
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
      {turns.length > 0 && composer}
      <Dialog open={settings} onOpenChange={setSettings}>
        <DialogContent className="settings-dialog">
          <DialogTitle>Video replies</DialogTitle>
          <DialogDescription>
            These choices apply to your next message.
          </DialogDescription>
          <div className="setting-row">
            <span>Explain it for</span>
            <Choice
              label="Audience"
              value={audience}
              onChange={setAudience}
              items={[
                { value: 'curious', label: 'Curious minds' },
                { value: 'kids', label: 'Young learners' },
                { value: 'advanced', label: 'Deeper understanding' },
              ]}
            />
          </div>
          <div className="setting-row">
            <span>Visuals</span>
            <Choice
              label="Visual style"
              value={visuals}
              onChange={setVisuals}
              items={[
                { value: 'illustrated', label: 'AI illustrations' },
                { value: 'simple', label: 'Simple slides' },
              ]}
            />
          </div>
          <p>
            Simple slides skip image generation. You still get a narrated video
            with titles and key ideas.
          </p>
          <button className="primary-button" onClick={() => setSettings(false)}>
            Done
          </button>
        </DialogContent>
      </Dialog>
      <Dialog open={help} onOpenChange={setHelp}>
        <DialogContent className="help-dialog">
          <DialogTitle>
            {connected === false ? 'Demo mode' : 'About Videogram'}
          </DialogTitle>
          <DialogDescription>
            Watch any example for free. With an OpenRouter connection you can
            ask your own questions and follow up in the same chat.
          </DialogDescription>
          {connected === false && (
            <p>
              To enable new videos locally, set <code>OPENROUTER_API_KEY</code>{' '}
              in <code>.env.local</code> and restart the server. On a hosted
              version, contact the site owner.
            </p>
          )}
          <p>
            Choose a length, voice, audience and visual style before sending.
            OpenRouter processes your question and recent replies to generate
            the script, images and audio. Usage may incur charges.
          </p>
          <p>
            Play, edit or download each video and its transcript. Save chat
            keeps completed videos in this browser. Unsaved changes clear on
            refresh or when switching chats.
          </p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
