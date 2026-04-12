import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export class TempFileService {
  private readonly trackedFiles = new Set<string>();

  createTrackedPngPath(prefix = 'glint-capture'): string {
    const filePath = path.join(
      os.tmpdir(),
      `${prefix}-${Date.now()}-${randomUUID()}.png`,
    );
    this.trackedFiles.add(filePath);
    return filePath;
  }

  async cleanupTrackedFiles(): Promise<void> {
    await Promise.allSettled(
      [...this.trackedFiles].map(async (filePath) => {
        await fs.rm(filePath, { force: true });
        this.trackedFiles.delete(filePath);
      }),
    );
  }
}
