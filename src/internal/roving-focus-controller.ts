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
  /**
   * Enables first-character typeahead (WAI-ARIA APG menus and listboxes): printable keys
   * typed in quick succession move focus to the next item whose text, as returned here,
   * starts with them (case-insensitive). Omit to disable typeahead.
   */
  typeahead?: ((item: T) => string) | undefined;
  /** Called after focus moved to `item`, e.g. to select it or to move the host's tab stop. */
  onNavigate?(item: T): void;
}

/** Milliseconds after which typed characters start a new typeahead search. */
const TYPEAHEAD_TIMEOUT = 500;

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
  #query = "";
  #queryTimer: ReturnType<typeof setTimeout> | undefined;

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
    this.resetTypeahead();
  }

  /** Clears the typeahead query so the next printable key starts a new search. */
  resetTypeahead(): void {
    clearTimeout(this.#queryTimer);
    this.#queryTimer = undefined;
    this.#query = "";
  }

  /** Index of the item matching the typeahead query after adding `key`, or `null`. */
  #typeaheadIndex(key: string, index: number, items: readonly T[]): number | null {
    const textOf = this.#options.typeahead;
    if (!textOf || key.length !== 1 || key === " ") {
      return null;
    }
    clearTimeout(this.#queryTimer);
    this.#queryTimer = setTimeout(() => {
      this.#query = "";
    }, TYPEAHEAD_TIMEOUT);
    this.#query += key.toLowerCase();

    // Repeating one character cycles through the items starting with it.
    const first = this.#query.charAt(0);
    const query = [...this.#query].every((char) => char === first) ? first : this.#query;
    // A single character searches from the next item; a longer prefix may keep the current one.
    const offset = query.length === 1 ? 1 : 0;
    for (let step = 0; step < items.length; step += 1) {
      const candidateIndex = (index + offset + step) % items.length;
      const candidate = items[candidateIndex];
      if (candidate && textOf(candidate).trim().toLowerCase().startsWith(query)) {
        return candidateIndex;
      }
    }
    return null;
  }

  /** Item an arrow, `Home` or `End` key moves to, or `null` when `key` is none of those. */
  #arrowTarget(key: string, index: number, items: readonly T[]): T | null {
    const length = items.length;
    if (this.#options.homeEnd && key === "Home") {
      return items[0] ?? null;
    }
    if (this.#options.homeEnd && key === "End") {
      return items[length - 1] ?? null;
    }
    const orientation = this.#options.orientation?.() ?? "both";
    const rtl = getComputedStyle(this.#host).direction === "rtl";
    const step = arrowStep(key, orientation, rtl);
    return step === 0 ? null : (items[(index + step + length) % length] ?? null);
  }

  /** Item the typeahead query (extended with `key`) matches, or `null`. */
  #typeaheadTarget(key: string, index: number, items: readonly T[]): T | null {
    const matchIndex = this.#typeaheadIndex(key, index, items);
    return matchIndex === null ? null : (items[matchIndex] ?? null);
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

    const arrowTarget = this.#arrowTarget(event.key, index, items);
    if (arrowTarget) {
      // Arrow, Home and End always navigate, even when the target is the current item
      // (a single item wraps onto itself).
      event.preventDefault();
      arrowTarget.focus();
      this.#options.onNavigate?.(arrowTarget);
      return;
    }

    const match = this.#typeaheadTarget(event.key, index, items);
    if (!match) {
      return;
    }
    event.preventDefault();
    // A typeahead match on the focused item (a longer prefix) keeps focus without navigating.
    if (match === current) {
      return;
    }
    match.focus();
    this.#options.onNavigate?.(match);
  };
}
