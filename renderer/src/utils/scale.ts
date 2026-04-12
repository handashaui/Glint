import type { Rect } from '../../../shared/contracts';

export interface Point {
  x: number;
  y: number;
}

export function getScale(renderedWidth: number, naturalWidth: number): number {
  if (!renderedWidth || !naturalWidth) {
    return 1;
  }

  return renderedWidth / naturalWidth;
}

export function toDocumentPoint(
  clientX: number,
  clientY: number,
  bounds: DOMRect,
  scale: number,
): Point {
  return {
    x: (clientX - bounds.left) / scale,
    y: (clientY - bounds.top) / scale,
  };
}

export function rectToCssRect(rect: Rect, scale: number): Rect {
  return {
    x: rect.x * scale,
    y: rect.y * scale,
    width: rect.width * scale,
    height: rect.height * scale,
  };
}
