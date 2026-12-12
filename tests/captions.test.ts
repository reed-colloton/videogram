import { test } from 'node:test';
import assert from 'node:assert/strict';
import { captionCues, webVtt } from '../lib/captions.ts';
import { demo } from '../lib/deck.ts';

void test('captions are ordered, complete and bounded by the individual clips', () => {
  const lengths = [3, 6, 12, 19, 60];
  const cues = captionCues(demo, lengths);
  assert.equal(cues[0].start, 0);
  assert.equal(cues.at(-1)!.end, 100);
  assert.equal(
    cues.map((c) => c.text).join(' '),
    demo.slides.map((s) => s.narration).join(' '),
  );
  for (const [i, cue] of cues.entries()) {
    assert.ok(cue.text.length <= 72);
    assert.ok(cue.end > cue.start);
    if (i) assert.equal(cue.start, cues[i - 1].end);
  }
  assert.ok(cues.some((c) => c.start === 9));
});

void test('native captions account for recording gaps and escape narration as text', () => {
  const slide = { ...demo.slides[0], narration: '<i>Test</i> & text\n--> 2' };
  const track = webVtt({ title: 'Test', slides: [slide, slide] }, [60, 1]);
  assert.match(track, /^WEBVTT\n\n00:00:00\.150 --> 00:01:00\.150/);
  assert.match(track, /00:01:00\.400 --> 00:01:01\.400/);
  assert.ok(track.includes('&lt;i&gt;Test&lt;/i&gt; &amp; text --&gt; 2'));
});
