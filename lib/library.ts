import { openDB, type DBSchema } from 'idb';
import type { ChatTurn } from './chat';

export type ChatSummary = {
  id: string;
  title: string;
  count: number;
  updated: number;
};

type SavedTurn = { turn: ChatTurn; images: (Blob | null)[] };
interface Library extends DBSchema {
  summaries: { key: string; value: ChatSummary };
  conversations: { key: string; value: SavedTurn[] };
}

// Listing the library shouldn't read video-sized blobs into memory.
async function database() {
  return openDB<Library>('videogram', 1, {
    upgrade(db) {
      db.createObjectStore('summaries');
      db.createObjectStore('conversations');
    },
  });
}

export async function listChats() {
  const db = await database();
  try {
    const chats = await db.getAll('summaries');
    return chats.sort((a, b) => b.updated - a.updated);
  } finally {
    db.close();
  }
}

export async function saveChat(turns: ChatTurn[]) {
  const complete = turns.filter((t) => t.status === 'ready');
  if (!complete.length) throw new Error('Finish a video before saving.');
  const id = complete[0].id;
  const records: SavedTurn[] = [];
  for (const turn of complete) {
    if (!turn.deck || turn.clips?.length !== turn.deck.slides.length)
      throw new Error('Incomplete video');
    const images: (Blob | null)[] = [];
    const slides = [];
    for (const { imageUrl, ...content } of turn.deck.slides) {
      // Object URLs belong to this document. Only store the underlying bytes.
      if (imageUrl) {
        if (!imageUrl.startsWith('blob:')) throw new Error('Invalid image URL');
        const response = await fetch(imageUrl);
        if (!response.ok) throw new Error('Image unavailable');
        images.push(await response.blob());
      } else images.push(null);
      slides.push(content);
    }
    records.push({
      turn: { ...turn, context: [], deck: { ...turn.deck, slides } },
      images,
    });
  }
  const db = await database();
  try {
    const tx = db.transaction(['summaries', 'conversations'], 'readwrite');
    await Promise.all([
      tx.objectStore('conversations').put(records, id),
      tx.objectStore('summaries').put(
        {
          id,
          title: complete[0].question,
          count: records.length,
          updated: Date.now(),
        },
        id,
      ),
      tx.done,
    ]);
  } finally {
    db.close();
  }
}

export async function openChat(id: string) {
  const db = await database();
  const urls: string[] = [];
  try {
    const records = await db.get('conversations', id);
    if (!records) throw new Error('Chat is no longer saved.');
    const turns = records.map(({ turn, images }) => {
      turn.deck!.slides.forEach((slide, i) => {
        if (!images[i]) return;
        slide.imageUrl = URL.createObjectURL(images[i]);
        urls.push(slide.imageUrl);
      });
      return turn;
    });
    return { turns, urls };
  } catch (error) {
    urls.forEach((url) => URL.revokeObjectURL(url));
    throw error;
  } finally {
    db.close();
  }
}

export async function deleteChat(id: string) {
  const db = await database();
  try {
    const tx = db.transaction(['summaries', 'conversations'], 'readwrite');
    await Promise.all([
      tx.objectStore('summaries').delete(id),
      tx.objectStore('conversations').delete(id),
      tx.done,
    ]);
  } finally {
    db.close();
  }
}
