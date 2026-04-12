import type { Rect } from '../../../shared/contracts';
import { rectToCssRect } from '../utils/scale';

interface Props {
  rect: Rect | null;
  scale: number;
}

export function SelectionLayer({ rect, scale }: Props) {
  if (!rect) {
    return null;
  }

  const cssRect = rectToCssRect(rect, scale);

  return (
    <div
      className="selection-rect"
      style={{
        left: cssRect.x,
        top: cssRect.y,
        width: cssRect.width,
        height: cssRect.height,
      }}
    />
  );
}
