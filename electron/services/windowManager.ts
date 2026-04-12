import { BrowserWindow } from 'electron';
import path from 'node:path';

export class WindowManager {
  private mainWindow: BrowserWindow | null = null;

  private windowReadyPromise: Promise<void> | null = null;

  async getMainWindow(): Promise<BrowserWindow> {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      await this.windowReadyPromise;
      return this.mainWindow;
    }

    const preloadPath = path.resolve(__dirname, '../preload.js');
    const window = new BrowserWindow({
      width: 1200,
      height: 800,
      minWidth: 960,
      minHeight: 640,
      show: false,
      titleBarStyle: 'hiddenInset',
      backgroundColor: '#f7f3eb',
      webPreferences: {
        preload: preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    this.mainWindow = window;
    this.windowReadyPromise = new Promise((resolve) => {
      window.webContents.once('did-finish-load', () => resolve());
    });

    window.on('closed', () => {
      this.mainWindow = null;
      this.windowReadyPromise = null;
    });

    if (process.env.VITE_DEV_SERVER_URL) {
      await window.loadURL(process.env.VITE_DEV_SERVER_URL);
    } else {
      await window.loadFile(path.resolve(__dirname, '../../renderer/index.html'));
    }

    await this.windowReadyPromise;
    return window;
  }

  async showAndFocus(): Promise<BrowserWindow> {
    const window = await this.getMainWindow();

    if (window.isMinimized()) {
      window.restore();
    }

    window.show();
    window.focus();
    return window;
  }

  async openImage(filePath: string): Promise<void> {
    const window = await this.showAndFocus();
    window.webContents.send('reader:open-image', { filePath });
  }
}
