export type BoundingBox = [number, number, number, number];

export interface OCRRequest {
  image_path: string;
}

export interface OCRWord {
  id: string;
  text: string;
  bbox: BoundingBox;
  line_id: string;
  confidence: number;
}

export interface OCRLine {
  id: string;
  text: string;
  bbox: BoundingBox;
  word_ids: string[];
}

export interface OCRResponse {
  image_width: number;
  image_height: number;
  lines: OCRLine[];
  words: OCRWord[];
}

export interface TranslateRequest {
  word: string;
  line_text: string;
  left_context: string;
  right_context: string;
}

export interface TranslateResponse {
  word: string;
  translation_zh: string;
  explanation_zh: string;
  source_context: string;
}

export interface ImageOpenPayload {
  filePath: string;
}

export interface OpenImageDialogResult {
  canceled: boolean;
  filePath: string | null;
}

export interface CaptureResult {
  canceled: boolean;
  filePath: string | null;
}

export interface CopyTextResult {
  ok: boolean;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GlintDesktopApi {
  onOpenImage(callback: (payload: ImageOpenPayload) => void): () => void;
  readImageDataUrl(filePath: string): Promise<string>;
  runOCR(filePath: string): Promise<OCRResponse>;
  translateWord(payload: TranslateRequest): Promise<TranslateResponse>;
  copyText(text: string): Promise<CopyTextResult>;
  captureScreenshot(): Promise<CaptureResult>;
  openImageDialog(): Promise<OpenImageDialogResult>;
}
