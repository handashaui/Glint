import type { TooltipState } from '../types/document';

interface Props {
  tooltip: TooltipState;
  scale: number;
  imageWidth: number;
  imageHeight: number;
}

export function HoverTooltip({
  tooltip,
  scale,
  imageWidth,
  imageHeight,
}: Props) {
  if (!tooltip.visible) {
    return null;
  }

  const width = 260;
  const left = Math.min(
    Math.max(16, tooltip.docX * scale + 12),
    Math.max(16, imageWidth - width - 16),
  );
  const top = tooltip.docY * scale > 92
    ? tooltip.docY * scale - 86
    : tooltip.docY * scale + 18;

  return (
    <div
      className="hover-tooltip"
      style={{
        left,
        top: Math.min(Math.max(12, top), Math.max(12, imageHeight - 92)),
      }}
    >
      {tooltip.loading ? (
        <div className="tooltip-loading">Loading...</div>
      ) : tooltip.error ? (
        <div className="tooltip-error">{tooltip.error}</div>
      ) : (
        <>
          <div className="tooltip-translation">{tooltip.translation}</div>
          <div className="tooltip-explanation">{tooltip.explanation}</div>
        </>
      )}
    </div>
  );
}
