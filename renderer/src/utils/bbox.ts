import type { BoundingBox, OCRResponse, OCRWord, Rect } from '../../../shared/contracts';
import type { Point } from './scale';

export function normalizeRect(start: Point, end: Point): Rect {
  const x = Math.min(start.x, end.x);
  const y = Math.min(start.y, end.y);
  const width = Math.abs(end.x - start.x);
  const height = Math.abs(end.y - start.y);

  return { x, y, width, height };
}

export function intersectsRect(bbox: BoundingBox, rect: Rect): boolean {
  const [x1, y1, x2, y2] = bbox;
  const rectRight = rect.x + rect.width;
  const rectBottom = rect.y + rect.height;

  return !(
    x2 < rect.x ||
    x1 > rectRight ||
    y2 < rect.y ||
    y1 > rectBottom
  );
}

export function buildSelectedText(
  doc: OCRResponse,
  selectedWordIds: string[],
): string {
  if (selectedWordIds.length === 0) {
    return '';
  }

  const selectedSet = new Set(selectedWordIds);
  const wordsById = new Map(doc.words.map((word) => [word.id, word] as const));
  const lines = doc.lines
    .map((line) => {
      const words = line.word_ids
        .filter((wordId) => selectedSet.has(wordId))
        .map((wordId) => wordsById.get(wordId))
        .filter((word): word is OCRWord => Boolean(word))
        .map((word) => word.text);

      return words.join(' ');
    })
    .filter(Boolean);

  return lines.join('\n');
}
