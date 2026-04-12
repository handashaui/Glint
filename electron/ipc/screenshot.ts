import { clipboard, dialog, ipcMain } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';

import type {
  CopyTextResult,
  OpenImageDialogResult,
} from '../../shared/contracts.js';
import { ScreenshotService } from '../services/screenshotService.js';

const imageMimeByExtension = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.bmp', 'image/bmp'],
]);

async function readImageDataUrl(filePath: string): Promise<string> {
  const extension = path.extname(filePath).toLowerCase();
  const mimeType = imageMimeByExtension.get(extension);
  if (!mimeType) {
    throw new Error(`Unsupported image type: ${extension || 'unknown'}`);
  }

  const imageBuffer = await fs.readFile(filePath);
  return `data:${mimeType};base64,${imageBuffer.toString('base64')}`;
}

export function registerDesktopHandlers(
  screenshotService: ScreenshotService,
): void {
  ipcMain.handle('screenshot:capture', async () => {
    return screenshotService.takeInteractiveScreenshot();
  });

  ipcMain.handle(
    'dialog:open-image',
    async (): Promise<OpenImageDialogResult> => {
      const result = await dialog.showOpenDialog({
        title: 'Open Image',
        properties: ['openFile'],
        filters: [
          {
            name: 'Images',
            extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'],
          },
        ],
      });

      return {
        canceled: result.canceled,
        filePath: result.canceled ? null : (result.filePaths[0] ?? null),
      };
    },
  );

  ipcMain.handle(
    'image:read-data-url',
    async (_event, payload: { filePath: string }) => {
      return readImageDataUrl(payload.filePath);
    },
  );

  ipcMain.handle(
    'clipboard:copy',
    async (_event, payload: { text: string }): Promise<CopyTextResult> => {
      clipboard.writeText(payload.text);
      return { ok: true };
    },
  );
}
