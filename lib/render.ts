import type { Slide } from './deck';
import { exampleArt, type ExampleId } from './examples';

export async function loadCover(sample: ExampleId, index: number) {
  const path = exampleArt(sample, index);
  if (!path) return;
  const image = new Image();
  image.src = path;
  await image.decode();
  return image;
}
function lines(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const result: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const token of paragraph.split(/\s+/)) {
      const pieces: string[] = [];
      let piece = '';
      for (const char of token) {
        if (piece && ctx.measureText(piece + char).width > width) {
          pieces.push(piece);
          piece = char;
        } else piece += char;
      }
      if (piece) pieces.push(piece);
      for (const word of pieces) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > width && line) {
          result.push(line);
          line = word;
        } else line = next;
      }
    }
    if (line) result.push(line);
  }
  return result;
}
function block(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  font: number,
  color: string,
  maxLines: number,
  weight = 400,
) {
  let size = font;
  let wrapped: string[];
  do {
    ctx.font = `${weight} ${size}px "DM Sans Variable", Arial, sans-serif`;
    wrapped = lines(ctx, text, width);
    if (wrapped.length <= maxLines) break;
    size -= 1;
  } while (size > 12);
  ctx.fillStyle = color;
  wrapped
    .slice(0, maxLines)
    .forEach((line, i) => ctx.fillText(line, x, y + i * size * 1.18));
  return Math.min(wrapped.length, maxLines) * size * 1.18;
}
export function drawSlide(
  canvas: HTMLCanvasElement,
  slide: Slide,
  index: number,
  count: number,
  generatedImage?: CanvasImageSource,
  cover?: HTMLImageElement,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not render the slides.');
  canvas.width = 1280;
  canvas.height = 720;
  if (generatedImage) {
    ctx.drawImage(generatedImage, 0, 0, 1280, 720);
    return;
  }
  const dark = index === 0 || index === count - 1;
  const fg = dark ? '#faf9f6' : '#191933';
  const muted = dark ? '#d1d1e4' : '#48485f';
  const accent = dark ? '#b4b2ff' : '#4946dd';
  const illustrated = cover;
  const width = illustrated ? 670 : 1152;
  const left = 64;
  ctx.fillStyle = dark ? '#191933' : '#faf9f6';
  ctx.fillRect(0, 0, 1280, 720);
  if (illustrated) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(782, 56, 445, 608, 36);
    ctx.clip();
    const sourceWidth = (cover.height * 445) / 608;
    ctx.drawImage(
      cover,
      (cover.width - sourceWidth) / 2,
      0,
      sourceWidth,
      cover.height,
      782,
      56,
      445,
      608,
    );
    ctx.restore();
  }
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = muted;
  ctx.font = '600 24px "DM Sans Variable", Arial, sans-serif';
  ctx.fillText('Videogram', left, 56);
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1}  /  ${count}`, left + width, 56);
  ctx.textAlign = 'left';
  block(ctx, slide.eyebrow, left, 150, width, 21, accent, 1, 650);
  const titleHeight = block(
    ctx,
    slide.title,
    left,
    196,
    width,
    illustrated ? 58 : 68,
    fg,
    illustrated ? 3 : 2,
    650,
  );
  block(ctx, slide.body, left, 212 + titleHeight, width, 29, muted, 3);
  if (illustrated) {
    const points = slide.points.join('   ·   ');
    block(ctx, points, left, 549, width, 21, accent, 2, 550);
  } else {
    slide.points.forEach((point, i) => {
      const x = left + i * 390;
      ctx.fillStyle = dark ? '#303051' : '#eae9fb';
      ctx.beginPath();
      ctx.roundRect(x, 480, 370, 138, 22);
      ctx.fill();
      block(ctx, `0${i + 1}`, x + 24, 500, 320, 20, accent, 1, 650);
      block(ctx, point, x + 24, 536, 324, 26, fg, 2, 600);
    });
  }
  const segment = (width - 6 * (count - 1)) / count;
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = i <= index ? accent : dark ? '#393958' : '#dcdbe8';
    ctx.fillRect(left + i * (segment + 6), 662, segment, 5);
  }
}
