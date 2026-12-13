import { EXPORT_GAP, EXPORT_LEAD_IN, type Deck } from './deck.ts';

// The speech API gives us one clip per slide, without word timestamps.
// Estimate cue boundaries within each clip by the length of the text.
export function captionCues(deck: Deck, durations: number[], exported = false) {
  let offset = exported ? EXPORT_LEAD_IN : 0;
  const cues: { start: number; end: number; text: string }[] = [];
  for (const [i, slide] of deck.slides.entries()) {
    const text = slide.narration.trim().replace(/\s+/g, ' ');
    const duration = durations[i];
    let from = 0;
    while (from < text.length) {
      let to = Math.min(from + 72, text.length);
      if (to < text.length) {
        const space = text.lastIndexOf(' ', to);
        if (space > from) to = space + 1;
      }
      cues.push({
        start: offset + (duration * from) / text.length,
        end: offset + (duration * to) / text.length,
        text: text.slice(from, to).trim(),
      });
      from = to;
    }
    offset += duration + (exported ? EXPORT_GAP : 0);
  }
  return cues;
}

export function webVtt(deck: Deck, durations: number[]) {
  const stamp = (s: number) =>
    new Date(Math.round(s * 1000)).toISOString().slice(11, 23);
  return (
    'WEBVTT\n\n' +
    captionCues(deck, durations, true)
      .map((cue) => {
        const escaped = cue.text
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;');
        return `${stamp(cue.start)} --> ${stamp(cue.end)}\n${escaped}\n\n`;
      })
      .join('')
  );
}
