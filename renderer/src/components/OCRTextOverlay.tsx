import type { OCRWord } from '../../../shared/contracts';

interface Props {
  words: OCRWord[];
  scale: number;
  hoveredWordId: string | null;
  selectedWordIds: string[];
  onWordEnter: (word: OCRWord) => void;
  onWordLeave: () => void;
}

export function OCRTextOverlay({
  words,
  scale,
  hoveredWordId,
  selectedWordIds,
  onWordEnter,
  onWordLeave,
}: Props) {
  const selectedWordSet = new Set(selectedWordIds);

  return (
    <div className="ocr-text-overlay">
      {words.map((word) => {
        const [x1, y1, x2, y2] = word.bbox;
        const isHovered = hoveredWordId === word.id;
        const isSelected = selectedWordSet.has(word.id);

        return (
          <button
            key={word.id}
            type="button"
            aria-label={word.text}
            className={`ocr-word-hitbox${isHovered ? ' is-hovered' : ''}${isSelected ? ' is-selected' : ''}`}
            style={{
              left: x1 * scale,
              top: y1 * scale,
              width: (x2 - x1) * scale,
              height: (y2 - y1) * scale,
            }}
            onMouseEnter={() => onWordEnter(word)}
            onMouseLeave={onWordLeave}
          />
        );
      })}
    </div>
  );
}
