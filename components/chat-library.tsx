'use client';
import { useState, useEffect } from 'react';
import { Bookmark, Check, Trash2, Library } from 'lucide-react';
import {
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogContent,
} from '@/components/ui/dialog';
import {
  deleteChat,
  listChats,
  openChat,
  saveChat,
  type ChatSummary,
} from '@/lib/library';
import type { ChatTurn } from '@/lib/chat';

export function ChatLibrary({
  turns,
  locked,
  onOpen,
}: {
  turns: ChatTurn[];
  locked: boolean;
  onOpen: (turns: ChatTurn[], urls: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<ChatSummary[]>([]);
  // Keep only an identity check here. Saved media should be collectible when switching chats.
  const [saved, setSaved] = useState<WeakRef<ChatTurn[]> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [remove, setRemove] = useState('');
  const ready = turns.some((t) => t.status === 'ready');
  const current = saved?.deref() === turns;
  useEffect(() => {
    if (!open) return;
    let ignore = false;
    listChats()
      .then((items) => {
        if (!ignore) setList(items);
      })
      .catch(() => {
        if (!ignore) setError('Browser storage is unavailable.');
      });
    return () => {
      ignore = true;
    };
  }, [open]);

  async function act(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError(
        'Unable to access saved chats. Check browser storage and available space.',
      );
      setOpen(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {ready && (
        <button
          className="text-button save-chat"
          disabled={locked || busy || current}
          title="Save completed replies in this browser"
          aria-label={current ? 'Chat saved' : 'Save chat'}
          onClick={() =>
            void act(async () => {
              await saveChat(turns);
              setSaved(new WeakRef(turns));
            })
          }
        >
          {current ? <Check size={17} /> : <Bookmark size={17} />}
          <span>{current ? 'Saved' : 'Save chat'}</span>
        </button>
      )}
      <button
        className="text-button library-button"
        disabled={locked || busy}
        aria-label="Saved chats"
        onClick={() => {
          setRemove('');
          setError('');
          setOpen(true);
        }}
      >
        <Library size={18} />
        <span>Saved chats</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="library-dialog">
          <DialogTitle>Saved chats</DialogTitle>
          <DialogDescription>
            Saved in this browser only. Opening a chat replaces your current
            conversation.
          </DialogDescription>
          {error && (
            <p role="alert" className="reply-error">
              {error}
            </p>
          )}
          {!error && !list.length && (
            <p className="library-empty">
              Choose “Save chat” after watching a video to keep it here.
            </p>
          )}
          {list.map((chat) => (
            <div className="library-row" key={chat.id}>
              <button
                className="library-entry"
                disabled={busy || locked}
                onClick={() =>
                  void act(async () => {
                    const data = await openChat(chat.id);
                    onOpen(data.turns, data.urls);
                    setSaved(new WeakRef(data.turns));
                    setOpen(false);
                  })
                }
              >
                <strong>{chat.title}</strong>
                <span>
                  {chat.count} {chat.count === 1 ? 'video' : 'videos'} ·{' '}
                  {new Date(chat.updated).toLocaleDateString()}
                </span>
              </button>
              {remove === chat.id ? (
                <>
                  <button className="text-button" onClick={() => setRemove('')}>
                    Cancel
                  </button>
                  <button
                    className="text-button delete-chat"
                    disabled={busy}
                    onClick={() =>
                      void act(async () => {
                        await deleteChat(chat.id);
                        setList((items) =>
                          items.filter((item) => item.id !== chat.id),
                        );
                        if (turns.some((t) => t.id === chat.id)) setSaved(null);
                        setRemove('');
                      })
                    }
                  >
                    Delete
                  </button>
                </>
              ) : (
                <button
                  aria-label={`Delete ${chat.title}`}
                  disabled={busy}
                  className="icon-button"
                  onClick={() => setRemove(chat.id)}
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
          ))}
        </DialogContent>
      </Dialog>
    </>
  );
}
