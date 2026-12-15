import type { ReactiveController, ReactiveControllerHost } from "lit";

type DescribedControl = HTMLElement & { ariaDescribedByElements?: readonly Element[] | null };

/**
 * Runtime support for describing an element across shadow roots. Mutable so tests can
 * exercise the fallback path; components read it on every update.
 */
export const descriptionSupport = {
  /** `ariaDescribedByElements` (ARIA element reflection) is available. */
  elementReflection:
    typeof Element !== "undefined" && "ariaDescribedByElements" in Element.prototype,
};

/**
 * Internal hook key through which a light DOM element (such as `<san-tooltip>`) describes
 * a component whose focusable control lives in its shadow root.
 */
export const descriptions: unique symbol = Symbol.for("sanctuary.descriptions");

/** A component that forwards external descriptions to its internal control. */
export interface DescriptionTarget extends Element {
  readonly [descriptions]: DescriptionController;
}

/** Whether `element` accepts descriptions through the internal hook. */
export function isDescriptionTarget(element: Element): element is DescriptionTarget {
  return descriptions in element;
}

const MIRROR_ID = "san-description";

function textOf(element: Element): string {
  return (element.textContent ?? "").replace(/\s+/g, " ").trim();
}

/**
 * Describes a host's internal control with light DOM elements: through
 * `ariaDescribedByElements` when supported, otherwise through a hidden in-shadow mirror
 * of their text referenced by `aria-describedby`.
 */
export class DescriptionController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #control: () => DescribedControl | null;
  readonly #describers: Element[] = [];
  readonly #observer: MutationObserver | null;
  #mirror: HTMLElement | null = null;
  #applied: DescribedControl | null = null;

  constructor(host: ReactiveControllerHost & HTMLElement, control: () => HTMLElement | null) {
    this.#host = host;
    this.#control = control;
    this.#observer =
      typeof MutationObserver === "undefined" ? null : new MutationObserver(() => this.#apply());
    host.addController(this);
  }

  /** Adds `element` to the control's description. */
  add(element: Element): void {
    if (!this.#describers.includes(element)) {
      this.#describers.push(element);
      this.#observe();
      this.#host.requestUpdate();
    }
  }

  /** Removes `element` from the control's description. */
  remove(element: Element): void {
    const index = this.#describers.indexOf(element);
    if (index !== -1) {
      this.#describers.splice(index, 1);
      this.#observe();
      this.#host.requestUpdate();
    }
  }

  hostUpdated(): void {
    this.#apply();
  }

  #observe(): void {
    this.#observer?.disconnect();
    for (const element of this.#describers) {
      this.#observer?.observe(element, { characterData: true, childList: true, subtree: true });
    }
  }

  #apply(): void {
    const control = this.#control();
    if (this.#applied && this.#applied !== control) {
      this.#clear(this.#applied);
    }
    this.#applied = control;
    if (!control) {
      return;
    }

    if (this.#describers.length === 0) {
      this.#clear(control);
      return;
    }

    if (descriptionSupport.elementReflection) {
      this.#removeMirror(control);
      control.ariaDescribedByElements = [...this.#describers];
      return;
    }

    if (!this.#mirror) {
      this.#mirror = document.createElement("span");
      this.#mirror.id = MIRROR_ID;
      this.#mirror.hidden = true;
    }
    if (this.#mirror.parentNode !== control.getRootNode()) {
      (control.getRootNode() as ParentNode).append(this.#mirror);
    }
    this.#mirror.textContent = this.#describers.map(textOf).join(" ");
    control.setAttribute("aria-describedby", MIRROR_ID);
  }

  #removeMirror(control: DescribedControl): void {
    if (this.#mirror) {
      this.#mirror.remove();
      this.#mirror = null;
      control.removeAttribute("aria-describedby");
    }
  }

  #clear(control: DescribedControl): void {
    this.#removeMirror(control);
    if ("ariaDescribedByElements" in control) {
      control.ariaDescribedByElements = null;
    }
  }
}
