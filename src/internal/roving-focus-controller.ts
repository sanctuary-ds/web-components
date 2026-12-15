import type { ReactiveController, ReactiveControllerHost } from "lit";

/**
 * Arrow-key axis of a roving focus composite. `both` accepts all four arrows
 * (radio groups); `horizontal` and `vertical` ignore the opposite axis (toolbars, tabs).
 */
export type RovingOrientation = "horizontal" | "vertical" | "both";

export interface RovingFocusOptions<T extends HTMLElement> {
  /** Ordered items that can currently receive focus (disabled items already excluded). */
  getItems(): readonly T[];
  /** Item the keyboard event originated from, or `null` when it is not one of the host's items. */
  findItem(event: KeyboardEvent): T | null;
  /** Arrow-key axis; defaults to `both`. Read on every key press. */
  orientation?: () => RovingOrientation;
  /** Whether `Home`/`End` jump to the first/last item; defaults to `false`. */
  homeEnd?: boolean;
  /** Called after focus moved to `item`, e.g. to select it or to move the host's tab stop. */
  onNavigate?(item: T): void;
}

const FORWARD_KEYS: Record<RovingOrientation, ReadonlySet<string>> = {
  both: new Set(["ArrowDown", "ArrowRight"]),
  horizontal: new Set(["ArrowRight"]),
  vertical: new Set(["ArrowDown"]),
};

const BACKWARD_KEYS: Record<RovingOrientation, ReadonlySet<string>> = {
  both: new Set(["ArrowUp", "ArrowLeft"]),
  horizontal: new Set(["ArrowLeft"]),
  vertical: new Set(["ArrowUp"]),
};

/** Signed step for an arrow key on the given axis (`0` for other keys); left/right flip under RTL. */
function arrowStep(key: string, orientation: RovingOrientation, rtl: boolean): number {
  const step = FORWARD_KEYS[orientation].has(key)
    ? 1
    : BACKWARD_KEYS[orientation].has(key)
      ? -1
      : 0;
  const horizontal = key === "ArrowLeft" || key === "ArrowRight";
  return rtl && horizontal ? -step : step;
}

/**
 * Keyboard navigation for composite widgets that use a roving tab stop (WAI-ARIA APG):
 * arrows move focus between items with wrap-around, skipping items the host excludes,
 * and optionally `Home`/`End` jump to the ends.
 *
 * The host keeps ownership of its tab-stop policy and of the `tabindex` it writes,
 * since those differ per widget (checked radio, sticky toolbar button, selected tab).
 */
export class RovingFocusController<T extends HTMLElement> implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #options: RovingFocusOptions<T>;

  constructor(host: ReactiveControllerHost & HTMLElement, options: RovingFocusOptions<T>) {
    this.#host = host;
    this.#options = options;
    host.addController(this);
  }

  hostConnected(): void {
    this.#host.addEventListener("keydown", this.#handleKeyDown);
  }

  hostDisconnected(): void {
    this.#host.removeEventListener("keydown", this.#handleKeyDown);
  }

  #targetIndex(key: string, index: number, length: number): number | null {
    if (this.#options.homeEnd && key === "Home") {
      return 0;
    }
    if (this.#options.homeEnd && key === "End") {
      return length - 1;
    }
    const orientation = this.#options.orientation?.() ?? "both";
    const rtl = getComputedStyle(this.#host).direction === "rtl";
    const step = arrowStep(key, orientation, rtl);
    return step === 0 ? null : (index + step + length) % length;
  }

  readonly #handleKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const current = this.#options.findItem(event);
    if (!current) {
      return;
    }
    const items = this.#options.getItems();
    // Keys from an item the host excludes (e.g. disabled) do nothing.
    const index = items.indexOf(current);
    if (index === -1) {
      return;
    }

    const nextIndex = this.#targetIndex(event.key, index, items.length);
    const next = nextIndex === null ? undefined : items[nextIndex];
    if (!next) {
      return;
    }

    event.preventDefault();
    next.focus();
    this.#options.onNavigate?.(next);
  };
}
