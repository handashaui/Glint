import type { GlintDesktopApi } from '../../../shared/contracts';

declare global {
  interface Window {
    glint: GlintDesktopApi;
  }
}

export {};
