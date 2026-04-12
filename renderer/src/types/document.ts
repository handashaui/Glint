import type {
  OCRResponse,
  OCRWord,
  Rect,
  TranslateResponse,
} from '../../../shared/contracts';

export type { OCRResponse, OCRWord, Rect, TranslateResponse };

export interface TooltipState {
  visible: boolean;
  docX: number;
  docY: number;
  wordId: string | null;
  loading: boolean;
  translation?: string;
  explanation?: string;
  error?: string;
}

export interface SelectionState {
  active: boolean;
  rect: Rect | null;
  selectedWordIds: string[];
  selectedText: string;
}
