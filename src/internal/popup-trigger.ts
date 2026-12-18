import type { ReactiveController, ReactiveControllerHost } from "lit";

type ReflectedControl = HTMLElement & { ariaControlsElements?: readonly Element[] | null };

/** Popup state a light DOM overlay (such as `<san-menu>`) exposes on its trigger. */
export interface PopupTriggerState {
  /** Popup type, e.g. `menu`. */
  haspopup: "menu";
  /** Whether the popup is open. */
  expanded: boolean;
  /** The popup element controlled by the trigger. */
  controls: Element;
}

/**
 * Internal hook key through which a light DOM overlay exposes its popup state on a
 * component whose focusable control lives in its shadow root.
 */
export const popupTrigger: unique symbol = Symbol.for("sanctuary.popupTrigger");

/** A component that forwards popup ARIA to its internal control. */
export interface PopupTriggerTarget extends Element {
  readonly [popupTrigger]: PopupTriggerController;
}

/** Whether `element` accepts popup state through the internal hook. */
export function isPopupTriggerTarget(element: Element): element is PopupTriggerTarget {
  return popupTrigger in element;
}

/**
 * Applies `aria-haspopup`, `aria-expanded` and (with ARIA element reflection)
 * `ariaControlsElements` to a host's internal control on behalf of a light DOM popup.
 * `aria-controls` cannot cross the shadow boundary by id, so it is omitted without
 * element reflection; it is optional in the WAI-ARIA menu button pattern.
 */
export class PopupTriggerController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #control: () => HTMLElement | null;
  #state: PopupTriggerState | null = null;
  #applied: ReflectedControl | null = null;

  constructor(host: ReactiveControllerHost & HTMLElement, control: () => HTMLElement | null) {
    this.#host = host;
    this.#control = control;
    host.addController(this);
  }

  /** Sets the popup state, or clears it with `null`. */
  set(state: PopupTriggerState | null): void {
    this.#state = state;
    this.#host.requestUpdate();
    // Apply at once as well so assistive technology sees the change with the popup.
    this.#apply();
  }

  hostUpdated(): void {
    this.#apply();
  }

  #apply(): void {
    const control = this.#control() as ReflectedControl | null;
    if (this.#applied && this.#applied !== control) {
      clear(this.#applied);
    }
    this.#applied = control;
    if (!control) {
      return;
    }
    const state = this.#state;
    if (!state) {
      clear(control);
      return;
    }
    control.setAttribute("aria-haspopup", state.haspopup);
    control.setAttribute("aria-expanded", String(state.expanded));
    if ("ariaControlsElements" in control) {
      control.ariaControlsElements = [state.controls];
    }
  }
}

function clear(control: ReflectedControl): void {
  control.removeAttribute("aria-haspopup");
  control.removeAttribute("aria-expanded");
  if ("ariaControlsElements" in control) {
    control.ariaControlsElements = null;
  }
}
