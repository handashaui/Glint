import 'dotenv/config';

import { app, globalShortcut } from 'electron';

import { registerDesktopHandlers } from './ipc/screenshot.js';
import { registerOCRHandlers } from './ipc/ocr.js';
import { registerTranslateHandlers } from './ipc/translate.js';
import { PythonService } from './services/pythonService.js';
import { ScreenshotService } from './services/screenshotService.js';
import { TempFileService } from './services/tempFileService.js';
import { WindowManager } from './services/windowManager.js';

const tempFileService = new TempFileService();
const screenshotService = new ScreenshotService(tempFileService);
const windowManager = new WindowManager();
const pythonService = new PythonService({
  appRootPath: process.cwd(),
});

async function captureFromShortcut(): Promise<void> {
  const result = await screenshotService.takeInteractiveScreenshot();
  if (!result.filePath) {
    return;
  }

  await windowManager.openImage(result.filePath);
}

async function bootstrap(): Promise<void> {
  await windowManager.getMainWindow();

  registerDesktopHandlers(screenshotService);
  registerOCRHandlers(pythonService);
  registerTranslateHandlers(pythonService);

  globalShortcut.register('CommandOrControl+G', () => {
    void captureFromShortcut();
  });

  void pythonService.ensureRunning().catch((error) => {
    console.error('FastAPI bootstrap skipped:', error);
  });
}

app.whenReady().then(() => {
  void bootstrap();

  app.on('activate', () => {
    void windowManager.showAndFocus();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  void pythonService.shutdown();
  void tempFileService.cleanupTrackedFiles();
});
