import { useEffect, useMemo, useRef, useState } from 'react';

import { ImageCanvas } from '../components/ImageCanvas';
import { emptySelectionState } from '../stores/readerStore';
import type { OCRResponse, Rect } from '../types/document';
import { useHoverTranslate } from '../hooks/useHoverTranslate';
import { useOCRDocument } from '../hooks/useOCRDocument';
import { buildSelectedText, intersectsRect, normalizeRect } from '../utils/bbox';
import type { Point } from '../utils/scale';

function getSelectedWordIds(doc: OCRResponse, rect: Rect | null): string[] {
  if (!rect) {
    return [];
  }

  return doc.words
    .filter((word) => intersectsRect(word.bbox, rect))
    .map((word) => word.id);
}

export function ReaderPage() {
  const {
    imagePath,
    ocrDoc,
    ocrStatus,
    ocrError,
    captureNewImage,
    chooseImage,
    retryOCR,
  } = useOCRDocument();
  const { hoveredWordId, tooltip, beginHover, clearHover, resetTooltip } =
    useHoverTranslate(ocrDoc);
  const [selection, setSelection] = useState(emptySelectionState);
  const dragStartRef = useRef<Point | null>(null);

  useEffect(() => {
    setSelection(emptySelectionState);
    resetTooltip();
  }, [imagePath, ocrDoc, resetTooltip]);

  useEffect(() => {
    const handleCopy = (event: KeyboardEvent) => {
      const isCopyCombo =
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'c';

      if (!isCopyCombo || !selection.selectedText) {
        return;
      }

      event.preventDefault();
      void window.glint.copyText(selection.selectedText);
    };

    window.addEventListener('keydown', handleCopy);
    return () => window.removeEventListener('keydown', handleCopy);
  }, [selection.selectedText]);

  const selectionLabel = useMemo(() => {
    if (!selection.selectedWordIds.length) {
      return 'Drag on the image to collect OCR text.';
    }

    return `${selection.selectedWordIds.length} words ready to copy`;
  }, [selection.selectedWordIds.length]);

  const handleSelectionStart = (point: Point) => {
    dragStartRef.current = point;
    clearHover();
    setSelection({
      active: true,
      rect: { x: point.x, y: point.y, width: 0, height: 0 },
      selectedWordIds: [],
      selectedText: '',
    });
  };

  const handleSelectionMove = (point: Point) => {
    if (!dragStartRef.current || !ocrDoc) {
      return;
    }

    const rect = normalizeRect(dragStartRef.current, point);
    const selectedWordIds = getSelectedWordIds(ocrDoc, rect);

    setSelection({
      active: true,
      rect,
      selectedWordIds,
      selectedText: buildSelectedText(ocrDoc, selectedWordIds),
    });
  };

  const handleSelectionEnd = () => {
    dragStartRef.current = null;

    setSelection((current) => {
      if (!current.rect || (current.rect.width < 4 && current.rect.height < 4)) {
        return emptySelectionState;
      }

      return {
        ...current,
        active: false,
      };
    });
  };

  return (
    <div className="reader-shell">
      <header className="reader-toolbar">
        <div>
          <div className="eyebrow">Glint MVP</div>
          <h1>Screenshot Reader</h1>
        </div>

        <div className="toolbar-actions">
          <button type="button" className="toolbar-button primary" onClick={() => void captureNewImage()}>
            New Capture
          </button>
          <button type="button" className="toolbar-button" onClick={() => void chooseImage()}>
            Open Image
          </button>
          <button
            type="button"
            className="toolbar-button"
            onClick={() => void retryOCR()}
            disabled={!imagePath}
          >
            Retry OCR
          </button>
        </div>
      </header>

      <main className="reader-main">
        <aside className="reader-sidebar">
          <section className="status-card">
            <div className="status-label">Shortcut</div>
            <div className="status-value">
              <kbd>Command</kbd> + <kbd>G</kbd>
            </div>
            <p>Use the global shortcut to trigger the native macOS capture flow.</p>
          </section>

          <section className="status-card">
            <div className="status-label">OCR</div>
            <div className={`status-pill is-${ocrStatus}`}>{ocrStatus}</div>
            <p>
              {ocrStatus === 'error'
                ? ocrError ?? 'Text recognition failed.'
                : ocrStatus === 'loading'
                  ? 'Recognizing text from the current screenshot.'
                  : ocrStatus === 'ready'
                    ? `${ocrDoc?.words.length ?? 0} words recognized in the current capture.`
                    : 'Waiting for the first screenshot.'}
            </p>
          </section>

          <section className="status-card">
            <div className="status-label">Selection</div>
            <div className="status-value">{selectionLabel}</div>
            <p>Drag over the image, then press Cmd+C to copy the OCR text in reading order.</p>
          </section>
        </aside>

        <section className="reader-surface">
          {ocrStatus === 'error' && imagePath ? (
            <div className="inline-banner error">
              <span>Text recognition failed. Retry.</span>
              <button type="button" className="toolbar-button" onClick={() => void retryOCR()}>
                Retry
              </button>
            </div>
          ) : null}

          {ocrStatus === 'loading' ? (
            <div className="inline-banner loading">
              <span>Running OCR on the current image...</span>
            </div>
          ) : null}

          <ImageCanvas
            imagePath={imagePath}
            ocrDoc={ocrDoc}
            hoveredWordId={hoveredWordId}
            selectedWordIds={selection.selectedWordIds}
            selectionRect={selection.rect}
            tooltip={tooltip}
            onWordEnter={beginHover}
            onWordLeave={clearHover}
            onSelectionStart={handleSelectionStart}
            onSelectionMove={handleSelectionMove}
            onSelectionEnd={handleSelectionEnd}
          />
        </section>
      </main>
    </div>
  );
}
