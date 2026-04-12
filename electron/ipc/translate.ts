import { ipcMain } from 'electron';

import type { TranslateRequest } from '../../shared/contracts.js';
import { PythonService } from '../services/pythonService.js';

export function registerTranslateHandlers(
  pythonService: PythonService,
): void {
  ipcMain.handle('translate:word', async (_event, payload: TranslateRequest) => {
    return pythonService.translateWord(payload);
  });
}
