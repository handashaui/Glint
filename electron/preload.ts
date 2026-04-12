import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';

import type { GlintDesktopApi } from './types/ipc.js';

const api: GlintDesktopApi = {
  onOpenImage(callback) {
    const listener = (_event: IpcRendererEvent, payload: { filePath: string }) => {
      callback(payload);
    };

    ipcRenderer.on('reader:open-image', listener);

    return () => {
      ipcRenderer.removeListener('reader:open-image', listener);
    };
  },
  readImageDataUrl(filePath) {
    return ipcRenderer.invoke('image:read-data-url', { filePath });
  },
  runOCR(filePath) {
    return ipcRenderer.invoke('ocr:run', { filePath });
  },
  translateWord(payload) {
    return ipcRenderer.invoke('translate:word', payload);
  },
  copyText(text) {
    return ipcRenderer.invoke('clipboard:copy', { text });
  },
  captureScreenshot() {
    return ipcRenderer.invoke('screenshot:capture');
  },
  openImageDialog() {
    return ipcRenderer.invoke('dialog:open-image');
  },
};

contextBridge.exposeInMainWorld('glint', api);
