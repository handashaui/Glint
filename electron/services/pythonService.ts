import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import path from 'node:path';

import type {
  OCRResponse,
  TranslateRequest,
  TranslateResponse,
} from '../../shared/contracts.js';

interface PythonServiceOptions {
  appRootPath: string;
  host?: string;
  port?: number;
  managedExternally?: boolean;
}

export class PythonService {
  private readonly host: string;

  private readonly port: number;

  private readonly managedExternally: boolean;

  private process: ChildProcessWithoutNullStreams | null = null;

  constructor(private readonly options: PythonServiceOptions) {
    this.host = options.host ?? '127.0.0.1';
    this.port = options.port ?? 8765;
    this.managedExternally =
      options.managedExternally ?? process.env.GLINT_PYTHON_MANAGED_EXTERNALLY === '1';
  }

  private get baseUrl(): string {
    return `http://${this.host}:${this.port}`;
  }

  async ensureRunning(): Promise<void> {
    if (await this.isHealthy()) {
      return;
    }

    if (this.managedExternally) {
      throw new Error(
        'GLINT_PYTHON_MANAGED_EXTERNALLY=1 is set, but no FastAPI server responded on /health.',
      );
    }

    if (!this.process) {
      this.process = this.startProcess();
    }

    await this.waitForHealth();
  }

  async runOCR(filePath: string): Promise<OCRResponse> {
    await this.ensureRunning();
    return this.postJson<OCRResponse>('/ocr', { image_path: filePath });
  }

  async translateWord(
    payload: TranslateRequest,
  ): Promise<TranslateResponse> {
    await this.ensureRunning();
    return this.postJson<TranslateResponse>('/translate', payload);
  }

  async shutdown(): Promise<void> {
    if (!this.process) {
      return;
    }

    const activeProcess = this.process;
    this.process = null;
    activeProcess.kill('SIGTERM');
  }

  private startProcess(): ChildProcessWithoutNullStreams {
    const pythonBinary = process.env.GLINT_PYTHON_BIN ?? 'python3';
    const pythonAppDir = path.resolve(this.options.appRootPath, 'python');
    const child = spawn(
      pythonBinary,
      [
        '-m',
        'uvicorn',
        'app:app',
        '--host',
        this.host,
        '--port',
        String(this.port),
        '--log-level',
        'warning',
      ],
      {
        cwd: pythonAppDir,
        stdio: 'pipe',
      },
    );

    child.stdout.on('data', (chunk) => {
      process.stdout.write(`[python] ${chunk}`);
    });

    child.stderr.on('data', (chunk) => {
      process.stderr.write(`[python] ${chunk}`);
    });

    child.on('exit', () => {
      this.process = null;
    });

    return child;
  }

  private async waitForHealth(timeoutMs = 12_000): Promise<void> {
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      if (await this.isHealthy()) {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 300));
    }

    throw new Error(
      `FastAPI service did not become healthy within ${timeoutMs}ms.`,
    );
  }

  private async isHealthy(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }

  private async postJson<T>(pathname: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}${pathname}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Python service request failed: ${errorText}`);
    }

    return (await response.json()) as T;
  }
}
