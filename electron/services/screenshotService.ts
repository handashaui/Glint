import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';

import type { CaptureResult } from '../../shared/contracts.js';
import { TempFileService } from './tempFileService.js';

export class ScreenshotService {
  constructor(private readonly tempFileService: TempFileService) {}

  async takeInteractiveScreenshot(): Promise<CaptureResult> {
    const filePath = this.tempFileService.createTrackedPngPath();

    await new Promise<void>((resolve) => {
      execFile('screencapture', ['-i', '-x', filePath], () => {
        resolve();
      });
    });

    try {
      const stats = await fs.stat(filePath);
      if (stats.size > 0) {
        return { canceled: false, filePath };
      }
    } catch {
      return { canceled: true, filePath: null };
    }

    return { canceled: true, filePath: null };
  }
}
