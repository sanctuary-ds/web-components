import { commands } from "vitest/browser";

/** Radio node as Chromium exposes it in its accessibility tree. */
export interface AxRadio {
  name: string;
  /** `"true"`, `"false"`, or `null` when the node exposes no checked state. */
  checked: string | null;
  disabled: boolean;
}

/** Accessibility node of a composite widget as Chromium exposes it. */
export interface AxNode {
  role: string;
  name: string;
  /** Accessible description (for example from `aria-describedby`), `""` when none. */
  description: string;
  /** `"true"`, `"false"`, or `null` when the node exposes no selected state. */
  selected: string | null;
  disabled: boolean;
  /** `"horizontal"`, `"vertical"`, or `null` when not exposed. */
  orientation: string | null;
  /** `"true"`, `"false"`, omitted when the node exposes no expanded state. */
  expanded?: string;
  /** Popup type such as `"menu"`, omitted when the node exposes none. */
  haspopup?: string;
}

declare module "vitest/browser" {
  interface BrowserCommands {
    axNodes: (roles: string[]) => Promise<AxNode[]>;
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

/**
 * Nodes with any of `roles` in Chromium's real accessibility tree (via the `axNodes` CDP
 * command in `vitest.config.ts`), reflecting `ElementInternals` ARIA.
 */
export function axNodes(roles: string[]): Promise<AxNode[]> {
  return commands.axNodes(roles);
}
