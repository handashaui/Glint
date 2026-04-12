import { ipcMain } from 'electron';

import { PythonService } from '../services/pythonService.js';

export function registerOCRHandlers(pythonService: PythonService): void {
  ipcMain.handle('ocr:run', async (_event, payload: { filePath: string }) => {
    return pythonService.runOCR(payload.filePath);
  });
}
