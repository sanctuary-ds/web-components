import { commands } from "vitest/browser";

/** Subset of Playwright `page.emulateMedia` options exposed to browser tests. */
export interface MediaEmulationOptions {
  forcedColors?: "active" | "none" | null;
  reducedMotion?: "reduce" | "no-preference" | null;
}

declare module "vitest/browser" {
  interface BrowserCommands {
    emulateMedia: (options: MediaEmulationOptions) => Promise<void>;
  }
}

/**
 * Emulates CSS media features (such as `forced-colors` and `prefers-reduced-motion`)
 * on the active Playwright page. Pass `null` values in `finally` to restore defaults.
 */
export function emulateMedia(options: MediaEmulationOptions): Promise<void> {
  return commands.emulateMedia(options);
}
