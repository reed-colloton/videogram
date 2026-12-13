import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import type { ChatTurn } from '../lib/chat.ts';
import { conversationContext } from '../lib/conversation.ts';
import {
  exampleArt,
  exampleAudio,
  exampleIds,
  examples,
} from '../lib/examples.ts';
import { deleteChat, listChats, openChat, saveChat } from '../lib/library.ts';
import { validateDeck } from '../lib/validation.ts';

void test('all example decks validate and have local art and narration for every slide', async () => {
  for (const id of exampleIds) {
    const { deck } = examples[id];
    assert.deepEqual(validateDeck(deck, deck.slides.length), deck);
    const art = await readFile(
      new URL(`../public/demo/${id}.webp`, import.meta.url),
    );
    assert.equal(art.toString('ascii', 8, 12), 'WEBP');
    for (const [i, slide] of deck.slides.entries()) {
      if (id === 'gps' || id === 'sunglasses') {
        const file = await readFile(
          new URL(`../public${exampleArt(id, i)}`, import.meta.url),
        );
        assert.equal(file.toString('ascii', 8, 12), 'WEBP');
      }
      const path = exampleAudio(id, i, slide.narration);
      assert.match(path!, /^\/demo\/[a-z]+-\d+.mp3$/);
      const clip = await readFile(new URL(`../public${path}`, import.meta.url));
      assert.ok(clip.length > 1000);
      assert.equal(exampleAudio(id, i, 'Revised narration'), undefined);
    }
  }
});

function video(id: string): ChatTurn {
  const deck = structuredClone(examples.eclipse.deck);
  return {
    id,
    deck,
    question: deck.title,
    status: 'ready',
    voice: 'longanlingxin',
    phase: '',
    audience: 'curious',
    count: deck.slides.length,
    context: [],
    clips: deck.slides.map((slide) => new Blob([slide.narration])),
  };
}

void test('saved chats survive revoked URLs and restore completed turns for playback and follow-ups', async () => {
  const first = video('first');
  const image = URL.createObjectURL(new Blob(['image']));
  first.deck!.slides[0].imageUrl = image;
  await saveChat([first, { ...video('failed'), status: 'error' }]);
  URL.revokeObjectURL(image);
  const list = await listChats();
  assert.equal(list.length, 1);
  assert.equal(list[0].count, 1);
  assert.equal(list[0].title, first.question);
  const { turns, urls } = await openChat('first');
  assert.equal(turns.length, 1);
  assert.equal(urls.length, 1);
  assert.notEqual(urls[0], image);
  assert.equal(urls[0], turns[0].deck!.slides[0].imageUrl);
  assert.equal(await (await fetch(urls[0])).text(), 'image');
  assert.equal(
    await turns[0].clips![0].text(),
    first.deck!.slides[0].narration,
  );
  assert.deepEqual(conversationContext(turns), conversationContext([first]));
  await saveChat([...turns, video('second')]);
  urls.forEach((url) => URL.revokeObjectURL(url));
  assert.deepEqual(
    (await listChats()).map((entry) => entry.count),
    [2],
  );

  // A failed update cannot replace a playable chat with incomplete data.
  await assert.rejects(saveChat([first]));
  assert.equal((await listChats())[0].count, 2);
  await deleteChat('first');
  assert.deepEqual(await listChats(), []);
  await assert.rejects(openChat('first'));
});

void test('incomplete replies and external image URLs are never persisted', async () => {
  await assert.rejects(saveChat([{ ...video('pending'), status: 'images' }]));
  const turn = video('external');
  turn.deck!.slides[0].imageUrl = 'https://example.com/photo';
  await assert.rejects(saveChat([turn]), /Invalid image/);
  await assert.rejects(saveChat([{ ...video('empty'), clips: [] }]));
  assert.deepEqual(await listChats(), []);
});
