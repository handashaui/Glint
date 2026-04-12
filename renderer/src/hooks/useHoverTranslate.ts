import { useCallback, useEffect, useRef, useState } from 'react';

import type { TranslateResponse } from '../../../shared/contracts';
import { emptyTooltipState } from '../stores/readerStore';
import type { OCRResponse, OCRWord, TooltipState } from '../types/document';
import { clearPendingTimer } from '../utils/debounce';
import { getContextForWord } from '../utils/sentence';

export function useHoverTranslate(doc: OCRResponse | null) {
  const [hoveredWordId, setHoveredWordId] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState>(emptyTooltipState);
  const timerRef = useRef<number | null>(null);
  const requestTokenRef = useRef(0);
  const cacheRef = useRef(new Map<string, TranslateResponse>());

  const clearHover = useCallback(() => {
    clearPendingTimer(timerRef.current);
    timerRef.current = null;
    requestTokenRef.current += 1;
    setHoveredWordId(null);
    setTooltip(emptyTooltipState);
  }, []);

  const beginHover = useCallback(
    (word: OCRWord) => {
      if (!doc) {
        return;
      }

      clearPendingTimer(timerRef.current);
      timerRef.current = null;
      setHoveredWordId(word.id);

      const token = requestTokenRef.current + 1;
      requestTokenRef.current = token;

      timerRef.current = window.setTimeout(async () => {
        const context = getContextForWord(word.id, doc);
        if (!context) {
          return;
        }

        const cacheKey = `${context.lineText}:${context.wordId}`;
        const cached = cacheRef.current.get(cacheKey);

        setTooltip({
          visible: true,
          docX: context.bbox[2],
          docY: context.bbox[1],
          wordId: context.wordId,
          loading: !cached,
          translation: cached?.translation_zh,
          explanation: cached?.explanation_zh,
        });

        if (cached) {
          return;
        }

        try {
          const result = await window.glint.translateWord({
            word: context.word,
            line_text: context.lineText,
            left_context: context.leftContext,
            right_context: context.rightContext,
          });

          if (requestTokenRef.current !== token) {
            return;
          }

          cacheRef.current.set(cacheKey, result);
          setTooltip({
            visible: true,
            docX: context.bbox[2],
            docY: context.bbox[1],
            wordId: context.wordId,
            loading: false,
            translation: result.translation_zh,
            explanation: result.explanation_zh,
          });
        } catch {
          if (requestTokenRef.current !== token) {
            return;
          }

          setTooltip({
            visible: true,
            docX: context.bbox[2],
            docY: context.bbox[1],
            wordId: context.wordId,
            loading: false,
            error: "Couldn't explain this word.",
          });
        }
      }, 350);
    },
    [doc],
  );

  useEffect(() => {
    cacheRef.current.clear();
    clearHover();
  }, [doc, clearHover]);

  useEffect(() => {
    return () => {
      clearPendingTimer(timerRef.current);
    };
  }, []);

  return {
    hoveredWordId,
    tooltip,
    beginHover,
    clearHover,
    resetTooltip: clearHover,
  };
}
