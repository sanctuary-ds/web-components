import { commands } from "vitest/browser";

/** Radio node as Chromium exposes it in its accessibility tree. */
export interface AxRadio {
  name: string;
  /** `"true"`, `"false"`, or `null` when the node exposes no checked state. */
  checked: string | null;
  disabled: boolean;
}

declare module "vitest/browser" {
  interface BrowserCommands {
    axRadios: () => Promise<AxRadio[]>;
  }
}

/**
 * Radios in Chromium's real accessibility tree (via the `axRadios` CDP command in
 * `vitest.config.ts`). Unlike DOM-based role queries, this reflects `ElementInternals` ARIA.
 */
export function axRadios(): Promise<AxRadio[]> {
  return commands.axRadios();
}
