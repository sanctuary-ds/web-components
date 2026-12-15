import { type CSSResultGroup, html, type PropertyDeclarations, type PropertyValues } from "lit";
import { supportsInternalsAria } from "../../internal/aria.js";
import { descriptions, isDescriptionTarget } from "../../internal/description.js";
import {
  AnchorPositionController,
  type OverlayPlacement,
} from "../../internal/overlay/anchor-position-controller.js";
import { overlaySupport } from "../../internal/overlay/support.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { ensureId } from "../../internal/unique-id.js";
import { resetStyles } from "../../styles/reset.js";
import { tooltipStyles } from "./san-tooltip.styles.js";

/** Preferred side of the tooltip; `start`/`end` follow the trigger's direction. */
export type TooltipPlacement = OverlayPlacement;

/** The single tooltip currently shown, so opening another one hides it first. */
let current: SanTooltip | null = null;

function deepActiveElement(): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}

/**
 * @summary Short, non-interactive description of a control, shown on hover and keyboard focus.
 *
 * @description
 * Plain tooltip on the Popover API: the host is a `popover="hint"` element (`manual`
 * fallback) rendered in the Top Layer and positioned next to its trigger with CSS Anchor
 * Positioning (JS fallback). Associate it with a trigger in the same tree through `for`
 * (an id, like `<label for>`) or the `anchor` property. The tooltip also becomes the
 * trigger's accessible description: native elements get its id in `aria-describedby`;
 * `<san-button>`, `<san-icon-button>` and `<san-toggle-button>` describe their inner
 * control. It follows WCAG 1.4.13: dismissible with Escape, hoverable, and persistent
 * while hovered or focused.
 *
 * @slot - Tooltip text. Keep it short and non-interactive.
 *
 * @cssprop --san-tooltip-background - Background color. Default: `var(--san-surface-inverse)`.
 * @cssprop --san-tooltip-color - Text color. Default: `var(--san-text-inverse)`.
 * @cssprop --san-tooltip-radius - Corner radius. Default: `var(--san-radius-sm)`.
 * @cssprop --san-tooltip-max-width - Maximum inline size. Default: `20rem`.
 * @cssprop --san-tooltip-offset - Gap between the trigger and the tooltip. Default: `var(--san-space-2)`.
 *
 * @fires beforetoggle - Native popover `ToggleEvent` before the tooltip opens or closes.
 * @fires toggle - Native popover `ToggleEvent` after the tooltip opened or closed.
 */
export class SanTooltip extends SanctuaryElement {
  static override styles: CSSResultGroup = [resetStyles, tooltipStyles];

  static override properties: PropertyDeclarations = {
    for: { type: String, reflect: true },
    placement: { type: String, reflect: true },
    showDelay: { type: Number, attribute: "show-delay" },
    hideDelay: { type: Number, attribute: "hide-delay" },
    disabled: { type: Boolean, reflect: true },
  };

  /** Id of the trigger element, resolved in the tooltip's root node (document or shadow root). */
  declare for: string;

  /** Preferred side: `top` (default), `bottom`, `start` or `end`. Flips when it does not fit. */
  declare placement: TooltipPlacement;

  /** Milliseconds the pointer rests on the trigger before showing. Keyboard focus shows at once. */
  declare showDelay: number;

  /** Milliseconds before hiding once the pointer leaves the trigger and the tooltip. */
  declare hideDelay: number;

  /** Never shows the tooltip; hides it when set while open. */
  declare disabled: boolean;

  #anchor: Element | null = null;
  #trigger: HTMLElement | null = null;
  #showTimer: ReturnType<typeof setTimeout> | undefined;
  #hideTimer: ReturnType<typeof setTimeout> | undefined;
  #triggerHovered = false;
  #tooltipHovered = false;
  #focusVisible = false;

  readonly #position = new AnchorPositionController(this, {
    prefix: "san-tooltip",
    setState: (name, active) => this.setCustomState(name, active),
  });

  constructor() {
    super();
    this.for = "";
    this.placement = "top";
    this.showDelay = 500;
    this.hideDelay = 100;
    this.disabled = false;
  }

  /**
   * Trigger element set programmatically; takes precedence over `for`. Use it for triggers
   * without an id.
   */
  get anchor(): Element | null {
    return this.#anchor;
  }

  set anchor(value: Element | null) {
    this.#anchor = value;
    if (this.isConnected) {
      this.#associate();
    }
  }

  /** Whether the tooltip is currently shown. */
  get open(): boolean {
    return this.matches(":popover-open");
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("popover", overlaySupport.popoverHint ? "hint" : "manual");
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "tooltip";
    } else {
      this.setAttribute("role", "tooltip");
    }
    this.addEventListener("toggle", this.#handleToggle);
    this.addEventListener("pointerenter", this.#handleTooltipEnter);
    this.addEventListener("pointerleave", this.#handleTooltipLeave);
    this.#associate();
  }

  override disconnectedCallback(): void {
    this.removeEventListener("toggle", this.#handleToggle);
    this.removeEventListener("pointerenter", this.#handleTooltipEnter);
    this.removeEventListener("pointerleave", this.#handleTooltipLeave);
    this.#clearTimers();
    this.#dismissed();
    this.#setTrigger(null);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("for") && this.isConnected) {
      this.#associate();
    }
    if (changed.has("disabled") && this.disabled) {
      this.hide();
    }
  }

  /** Shows the tooltip next to its trigger. A no-op while disabled or without a trigger. */
  show(): void {
    this.#clearTimers();
    const trigger = this.#trigger;
    if (this.disabled || !trigger || !this.isConnected || this.open) {
      return;
    }
    if (current && current !== this) {
      current.hide();
    }
    this.#position.attach(trigger, this.placement);
    this.showPopover();
    if (!this.open) {
      return;
    }
    current = this;
    this.#position.update();
    document.addEventListener("keydown", this.#handleDocumentKeydown, { capture: true });
  }

  /** Hides the tooltip. */
  hide(): void {
    this.#clearTimers();
    if (this.open) {
      this.hidePopover();
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }

  #associate(): void {
    const root = this.getRootNode() as Document | ShadowRoot;
    const resolved = this.#anchor ?? (this.for ? (root.getElementById?.(this.for) ?? null) : null);
    this.#setTrigger(resolved instanceof HTMLElement ? resolved : null);
  }

  #setTrigger(trigger: HTMLElement | null): void {
    const previous = this.#trigger;
    if (previous === trigger) {
      return;
    }
    if (previous) {
      this.hide();
      this.#position.detach();
      previous.removeEventListener("pointerenter", this.#handleTriggerEnter);
      previous.removeEventListener("pointerleave", this.#handleTriggerLeave);
      previous.removeEventListener("pointerdown", this.#handleTriggerActivate);
      previous.removeEventListener("keydown", this.#handleTriggerKeydown);
      previous.removeEventListener("focusin", this.#handleTriggerFocusIn);
      previous.removeEventListener("focusout", this.#handleTriggerFocusOut);
      this.#undescribe(previous);
    }
    this.#trigger = trigger;
    this.#triggerHovered = false;
    this.#focusVisible = false;
    if (trigger) {
      trigger.addEventListener("pointerenter", this.#handleTriggerEnter);
      trigger.addEventListener("pointerleave", this.#handleTriggerLeave);
      trigger.addEventListener("pointerdown", this.#handleTriggerActivate);
      trigger.addEventListener("keydown", this.#handleTriggerKeydown);
      trigger.addEventListener("focusin", this.#handleTriggerFocusIn);
      trigger.addEventListener("focusout", this.#handleTriggerFocusOut);
      this.#describe(trigger);
    }
  }

  #describe(trigger: HTMLElement): void {
    if (isDescriptionTarget(trigger)) {
      trigger[descriptions].add(this);
      return;
    }
    const id = ensureId(this, "san-tooltip");
    const ids = (trigger.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    if (!ids.includes(id)) {
      ids.push(id);
    }
    trigger.setAttribute("aria-describedby", ids.join(" "));
  }

  #undescribe(trigger: HTMLElement): void {
    if (isDescriptionTarget(trigger)) {
      trigger[descriptions].remove(this);
      return;
    }
    const ids = (trigger.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter((id) => id && id !== this.id);
    if (ids.length > 0) {
      trigger.setAttribute("aria-describedby", ids.join(" "));
    } else {
      trigger.removeAttribute("aria-describedby");
    }
  }

  #clearTimers(): void {
    clearTimeout(this.#showTimer);
    clearTimeout(this.#hideTimer);
    this.#showTimer = undefined;
    this.#hideTimer = undefined;
  }

  #scheduleShow(): void {
    clearTimeout(this.#hideTimer);
    if (this.open || this.#showTimer !== undefined) {
      return;
    }
    this.#showTimer = setTimeout(() => {
      this.#showTimer = undefined;
      this.show();
    }, this.showDelay);
  }

  #scheduleHide(): void {
    clearTimeout(this.#showTimer);
    this.#showTimer = undefined;
    clearTimeout(this.#hideTimer);
    this.#hideTimer = setTimeout(() => {
      this.#hideTimer = undefined;
      if (!this.#triggerHovered && !this.#tooltipHovered && !this.#focusVisible) {
        this.hide();
      }
    }, this.hideDelay);
  }

  /** Cleans up after the popover closed (hide(), native light dismiss or removal). */
  #dismissed(): void {
    if (current === this) {
      current = null;
    }
    this.#position.release();
    document.removeEventListener("keydown", this.#handleDocumentKeydown, { capture: true });
  }

  readonly #handleToggle = (event: Event): void => {
    if ((event as ToggleEvent).newState === "closed") {
      this.#tooltipHovered = false;
      this.#dismissed();
    }
  };

  readonly #handleTriggerEnter = (event: PointerEvent): void => {
    if (event.pointerType === "touch") {
      return;
    }
    this.#triggerHovered = true;
    this.#scheduleShow();
  };

  readonly #handleTriggerLeave = (event: PointerEvent): void => {
    if (event.pointerType === "touch") {
      return;
    }
    this.#triggerHovered = false;
    this.#scheduleHide();
  };

  readonly #handleTooltipEnter = (): void => {
    this.#tooltipHovered = true;
    clearTimeout(this.#hideTimer);
    this.#hideTimer = undefined;
  };

  readonly #handleTooltipLeave = (): void => {
    this.#tooltipHovered = false;
    this.#scheduleHide();
  };

  readonly #handleTriggerActivate = (): void => {
    this.hide();
  };

  readonly #handleTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Enter" || event.key === " ") {
      this.hide();
    }
  };

  readonly #handleTriggerFocusIn = (): void => {
    this.#focusVisible = deepActiveElement()?.matches(":focus-visible") ?? false;
    if (this.#focusVisible) {
      this.show();
    }
  };

  readonly #handleTriggerFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && this.#trigger?.contains(next)) {
      return;
    }
    this.#focusVisible = false;
    if (!this.#triggerHovered && !this.#tooltipHovered) {
      this.hide();
    }
  };

  readonly #handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.open) {
      // Consumed so an enclosing dialog or popover stays open (WCAG 1.4.13 dismissible).
      event.preventDefault();
      event.stopPropagation();
      this.hide();
    }
  };
}
