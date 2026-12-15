import { commands } from "vitest/browser";

declare module "vitest/browser" {
  interface BrowserCommands {
    mouseClick: (x: number, y: number) => Promise<void>;
    mouseMove: (x: number, y: number) => Promise<void>;
    mouseDown: () => Promise<void>;
    mouseUp: () => Promise<void>;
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

/** Center of an element's border box in test-frame viewport coordinates. */
function centerOf(element: Element): { x: number; y: number } {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/**
 * Moves the trusted mouse over the center of `element`, so it (and its shadow host
 * chain) matches `:hover`. Works for elements inside shadow roots.
 */
export function mouseHover(element: Element): Promise<void> {
  const { x, y } = centerOf(element);
  return commands.mouseMove(x, y);
}

/** Moves over the center of `element` and holds the button down, so it matches `:active`. */
export async function mousePress(element: Element): Promise<void> {
  await mouseHover(element);
  await commands.mouseDown();
}

/**
 * Restores a neutral pointer: moves to the frame's top-left corner, then releases the
 * button, so a pending press never turns into a click on the element under test.
 */
export async function mouseReset(): Promise<void> {
  await commands.mouseMove(0, 0);
  await commands.mouseUp();
}
