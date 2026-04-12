import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';

import type { OCRResponse, OCRWord, Rect, TooltipState } from '../types/document';
import type { Point } from '../utils/scale';
import { OCRTextOverlay } from './OCRTextOverlay';
import { SelectionLayer } from './SelectionLayer';
import { HoverTooltip } from './HoverTooltip';
import { getScale, toDocumentPoint } from '../utils/scale';

interface Props {
  imagePath: string | null;
  ocrDoc: OCRResponse | null;
  hoveredWordId: string | null;
  selectedWordIds: string[];
  selectionRect: Rect | null;
  tooltip: TooltipState;
  onWordEnter: (word: OCRWord) => void;
  onWordLeave: () => void;
  onSelectionStart: (point: Point) => void;
  onSelectionMove: (point: Point) => void;
  onSelectionEnd: () => void;
}

export function ImageCanvas({
  imagePath,
  ocrDoc,
  hoveredWordId,
  selectedWordIds,
  selectionRect,
  tooltip,
  onWordEnter,
  onWordLeave,
  onSelectionStart,
  onSelectionMove,
  onSelectionEnd,
}: Props) {
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [imageRect, setImageRect] = useState({ width: 0, height: 0 });
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [imageLoadError, setImageLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!imageRef.current) {
      return;
    }

    const node = imageRef.current;
    const observer = new ResizeObserver(() => {
      const rect = node.getBoundingClientRect();
      setImageRect({
        width: rect.width,
        height: rect.height,
      });
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, [imageSrc]);

  useEffect(() => {
    let isActive = true;

    setImageRect({ width: 0, height: 0 });
    setImageSrc(null);
    setImageLoadError(null);

    if (!imagePath) {
      return () => {
        isActive = false;
      };
    }

    void window.glint
      .readImageDataUrl(imagePath)
      .then((dataUrl) => {
        if (isActive) {
          setImageSrc(dataUrl);
        }
      })
      .catch((error) => {
        if (isActive) {
          setImageLoadError(
            error instanceof Error ? error.message : 'Could not load image.',
          );
        }
      });

    return () => {
      isActive = false;
    };
  }, [imagePath]);

  const scale = useMemo(
    () => getScale(imageRect.width, ocrDoc?.image_width ?? 0),
    [imageRect.width, ocrDoc?.image_width],
  );

  const readPoint = (event: PointerEvent<HTMLDivElement>): Point | null => {
    if (!imageRef.current || !ocrDoc) {
      return null;
    }

    const rect = imageRef.current.getBoundingClientRect();
    return toDocumentPoint(event.clientX, event.clientY, rect, scale);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !ocrDoc) {
      return;
    }

    const point = readPoint(event);
    if (!point) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    onSelectionStart(point);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      return;
    }

    const point = readPoint(event);
    if (!point) {
      return;
    }

    onSelectionMove(point);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    onSelectionEnd();
  };

  if (!imagePath) {
    return (
      <div className="empty-canvas">
        <div className="empty-title">Ready for the first capture</div>
        <div className="empty-copy">
          Press <kbd>Command</kbd> + <kbd>G</kbd> or use the toolbar to drop a screenshot into the reader.
        </div>
      </div>
    );
  }

  if (imageLoadError) {
    return (
      <div className="empty-canvas">
        <div className="empty-title">Image could not be loaded</div>
        <div className="empty-copy">{imageLoadError}</div>
      </div>
    );
  }

  if (!imageSrc) {
    return (
      <div className="empty-canvas">
        <div className="empty-title">Loading image...</div>
        <div className="empty-copy">Reading the captured image through the desktop bridge.</div>
      </div>
    );
  }

  return (
    <div className="canvas-scroll">
      <div
        className="canvas-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <img
          ref={imageRef}
          className="reader-image"
          src={imageSrc}
          alt="Captured document"
          onLoad={(event) => {
            setImageRect({
              width: event.currentTarget.getBoundingClientRect().width,
              height: event.currentTarget.getBoundingClientRect().height,
            });
          }}
        />

        {ocrDoc ? (
          <div
            className="overlay-root"
            style={{
              width: imageRect.width,
              height: imageRect.height,
            }}
          >
            <OCRTextOverlay
              words={ocrDoc.words}
              scale={scale}
              hoveredWordId={hoveredWordId}
              selectedWordIds={selectedWordIds}
              onWordEnter={onWordEnter}
              onWordLeave={onWordLeave}
            />
            <SelectionLayer rect={selectionRect} scale={scale} />
            <HoverTooltip
              tooltip={tooltip}
              scale={scale}
              imageWidth={imageRect.width}
              imageHeight={imageRect.height}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
