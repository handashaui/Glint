import type { OCRResponse, Rect } from '../types/document';
import type { SelectionState, TooltipState } from '../types/document';

export interface ReaderState {
  imagePath: string | null;
  ocrDoc: OCRResponse | null;
  ocrStatus: 'idle' | 'loading' | 'ready' | 'error';
  ocrError: string | null;
  selection: SelectionState;
  tooltip: TooltipState;
}

export const emptyTooltipState: TooltipState = {
  visible: false,
  docX: 0,
  docY: 0,
  wordId: null,
  loading: false,
};

export const emptySelectionState: SelectionState = {
  active: false,
  rect: null,
  selectedWordIds: [],
  selectedText: '',
};

export function createInitialReaderState(): ReaderState {
  return {
    imagePath: null,
    ocrDoc: null,
    ocrStatus: 'idle',
    ocrError: null,
    selection: emptySelectionState,
    tooltip: emptyTooltipState,
  };
}

export function isTinySelection(rect: Rect | null): boolean {
  if (!rect) {
    return true;
  }

  return rect.width < 4 || rect.height < 4;
}
