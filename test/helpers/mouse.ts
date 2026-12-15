import { commands } from "vitest/browser";

declare module "vitest/browser" {
  interface BrowserCommands {
    mouseClick: (x: number, y: number) => Promise<void>;
  }
}

/**
 * Trusted mouse click at viewport coordinates of the test frame (via the `mouseClick`
 * Playwright command in `vitest.config.ts`). Reaches targets without an element, such as
 * a modal dialog's `::backdrop`.
 */
export function mouseClick(x: number, y: number): Promise<void> {
  return commands.mouseClick(x, y);
}
