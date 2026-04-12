import { useCallback, useEffect, useRef, useState } from 'react';

import type { OCRResponse } from '../types/document';

interface OCRDocumentState {
  imagePath: string | null;
  ocrDoc: OCRResponse | null;
  ocrStatus: 'idle' | 'loading' | 'ready' | 'error';
  ocrError: string | null;
}

export function useOCRDocument() {
  const [state, setState] = useState<OCRDocumentState>({
    imagePath: null,
    ocrDoc: null,
    ocrStatus: 'idle',
    ocrError: null,
  });
  const requestIdRef = useRef(0);

  const openImage = useCallback(async (filePath: string) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setState({
      imagePath: filePath,
      ocrDoc: null,
      ocrStatus: 'loading',
      ocrError: null,
    });

    try {
      const result = await window.glint.runOCR(filePath);
      if (requestId !== requestIdRef.current) {
        return;
      }

      setState({
        imagePath: filePath,
        ocrDoc: result,
        ocrStatus: 'ready',
        ocrError: null,
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setState({
        imagePath: filePath,
        ocrDoc: null,
        ocrStatus: 'error',
        ocrError:
          error instanceof Error
            ? error.message
            : 'Text recognition failed.',
      });
    }
  }, []);

  useEffect(() => {
    return window.glint.onOpenImage(({ filePath }) => {
      void openImage(filePath);
    });
  }, [openImage]);

  const captureNewImage = useCallback(async () => {
    const result = await window.glint.captureScreenshot();
    if (result.filePath) {
      await openImage(result.filePath);
    }
  }, [openImage]);

  const chooseImage = useCallback(async () => {
    const result = await window.glint.openImageDialog();
    if (result.filePath) {
      await openImage(result.filePath);
    }
  }, [openImage]);

  const retryOCR = useCallback(async () => {
    if (state.imagePath) {
      await openImage(state.imagePath);
    }
  }, [openImage, state.imagePath]);

  return {
    ...state,
    openImage,
    captureNewImage,
    chooseImage,
    retryOCR,
  };
}
