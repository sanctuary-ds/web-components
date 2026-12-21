import { type CSSResultGroup, html, type PropertyDeclarations, type PropertyValues } from "lit";
import { supportsInternalsAria } from "../../internal/aria.js";
import {
  AnchorPositionController,
  type OverlayAlign,
  type OverlayPlacement,
} from "../../internal/overlay/anchor-position-controller.js";
import { hostPanelStyles } from "../../internal/panel.styles.js";
import { isPopupTriggerTarget, popupTrigger } from "../../internal/popup-trigger.js";
import { RovingFocusController } from "../../internal/roving-focus-controller.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { ensureId } from "../../internal/unique-id.js";
import { resetStyles } from "../../styles/reset.js";
import { SanMenuItem } from "../menu-item/san-menu-item.js";
import { menuStyles } from "./san-menu.styles.js";

/**
 * Side of the trigger the menu opens on, optionally followed by its alignment:
 * `-start`/`-end` align the menu's edge with the trigger's (logical, RTL aware, and the top
 * or bottom edge for the `start`/`end` sides); no suffix centers it.
 */
export type MenuPlacement = OverlayPlacement | `${OverlayPlacement}-${"start" | "end"}`;

/** Detail of the `select` event. */
export interface MenuSelectDetail {
  /** The activated item. */
  item: SanMenuItem;
  /** The item's `value`. */
  value: string;
}

const PLACEMENT_SIDES = new Set<string>(["top", "bottom", "start", "end"]);

/** Splits a placement into side and alignment; unknown values fall back to `bottom-start`. */
function parsePlacement(placement: string): [OverlayPlacement, OverlayAlign] {
  const [side = "", align] = placement.split("-");
  if (!PLACEMENT_SIDES.has(side)) {
    return ["bottom", "start"];
  }
  return [side as OverlayPlacement, align === "start" || align === "end" ? align : "center"];
}

/** Text of an item's label (its unslotted content), used for typeahead. */
function labelOf(item: SanMenuItem): string {
  let text = "";
  for (const node of item.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent ?? "";
    } else if (node instanceof Element && !node.hasAttribute("slot")) {
      text += node.textContent ?? "";
    }
  }
  return text;
}

/**
 * @summary Menu of actions opened from a trigger button (WAI-ARIA menu button pattern).
 *
 * @description
 * The host is a `popover="auto"` element rendered in the Top Layer next to its trigger
 * with CSS Anchor Positioning (JS fallback): clicking outside closes it and only one menu
 * is open at a time. Associate it with a trigger in the same tree through `for` (an id,
 * like `<label for>`) or the `anchor` property. The trigger gets `aria-haspopup="menu"`,
 * `aria-expanded` and `aria-controls`; `<san-button>`, `<san-icon-button>` and
 * `<san-toggle-button>` expose them on their inner control.
 *
 * Keyboard: Enter, Space or ArrowDown on the trigger open the menu on the first item and
 * ArrowUp on the last; inside it, arrows, Home/End and first-character typeahead move
 * focus, Enter/Space activate, and Escape or Tab close it and return focus to the
 * trigger (Escape does not close an enclosing `<san-dialog>`).
 *
 * @slot - `<san-menu-item>` and `<san-menu-separator>` elements.
 *
 * @cssprop --san-menu-background - Panel background. Default: `var(--san-surface-raised-2)`.
 * @cssprop --san-menu-border-color - Panel border color. Default: `var(--san-border-subtle)`.
 * @cssprop --san-menu-radius - Panel corner radius. Default: `var(--san-radius-md)`.
 * @cssprop --san-menu-shadow - Panel shadow. Default: `var(--san-elevation-3)`.
 * @cssprop --san-menu-padding - Space around the items. Default: `var(--san-space-1)`.
 * @cssprop --san-menu-min-width - Minimum inline size. Default: `10rem`.
 * @cssprop --san-menu-max-width - Maximum inline size. Default: `20rem`.
 * @cssprop --san-menu-max-height - Maximum block size before scrolling. Default: `24rem`.
 * @cssprop --san-menu-offset - Gap between the trigger and the menu. Default: `var(--san-space-1)`.
 *
 * @fires select - Cancelable `CustomEvent<MenuSelectDetail>` when an enabled item is activated. Unless canceled, the menu closes and focus returns to the trigger.
 * @fires beforetoggle - Native popover `ToggleEvent` before the menu opens or closes.
 * @fires toggle - Native popover `ToggleEvent` after the menu opened or closed.
 */
export class SanMenu extends SanctuaryElement {
  static override styles: CSSResultGroup = [resetStyles, hostPanelStyles, menuStyles];

  static override properties: PropertyDeclarations = {
    for: { type: String, reflect: true },
    placement: { type: String, reflect: true },
  };

  /** Id of the trigger element, resolved in the menu's root node (document or shadow root). */
  declare for: string;

  /** Side and alignment relative to the trigger; defaults to `bottom-start`. Flips when it does not fit. */
  declare placement: MenuPlacement;

  #anchor: Element | null = null;
  #trigger: HTMLElement | null = null;
  #openAtPointerDown = false;
  /** Host attributes this menu wrote on the trigger, so they are removed whatever it becomes. */
  #hostAria: { attributes: boolean; controlsId: boolean } = {
    attributes: false,
    controlsId: false,
  };
  #focusedItem: SanMenuItem | null = null;
  #focusedIndex = -1;
  #roving: RovingFocusController<SanMenuItem>;
  #disabledObserver: MutationObserver | null = null;

  readonly #position = new AnchorPositionController(this, {
    prefix: "san-menu",
    setState: (name, active) => this.setCustomState(name, active),
  });

  constructor() {
    super();
    this.#roving = new RovingFocusController<SanMenuItem>(this, {
      getItems: () => this.#enabledItems(),
      findItem: (event) => {
        const target = event.target;
        return target instanceof SanMenuItem && this.contains(target) ? target : null;
      },
      orientation: () => "vertical",
      homeEnd: true,
      typeahead: labelOf,
    });
    this.for = "";
    this.placement = "bottom-start";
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

  /** Whether the menu is currently open. */
  get open(): boolean {
    return this.matches(":popover-open");
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.setAttribute("popover", "auto");
    ensureId(this, "san-menu");
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "menu";
    } else {
      this.setAttribute("role", "menu");
    }
    this.addEventListener("toggle", this.#handleToggle);
    this.addEventListener("focusin", this.#handleFocusIn);
    this.addEventListener("keydown", this.#handleKeydown);
    this.addEventListener("click", this.#handleClick);
    this.addEventListener("pointermove", this.#handlePointerMove);
    this.addEventListener("mousedown", this.#handleMouseDown);
    this.#associate();
  }

  override disconnectedCallback(): void {
    this.removeEventListener("toggle", this.#handleToggle);
    this.removeEventListener("focusin", this.#handleFocusIn);
    this.removeEventListener("keydown", this.#handleKeydown);
    this.removeEventListener("click", this.#handleClick);
    this.removeEventListener("pointermove", this.#handlePointerMove);
    this.removeEventListener("mousedown", this.#handleMouseDown);
    this.#dismissed();
    this.#setTrigger(null);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("for") && this.isConnected) {
      this.#associate();
    }
  }

  /** Opens the menu next to its trigger and focuses the first enabled item. */
  show(): void {
    this.#openMenu("first");
  }

  /** Closes the menu. */
  hide(): void {
    if (this.open) {
      this.hidePopover();
    }
  }

  /** Opens the menu when closed, closes it when open. */
  toggle(): void {
    if (this.open) {
      this.hide();
    } else {
      this.show();
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }

  #enabledItems(): SanMenuItem[] {
    return [...this.querySelectorAll<SanMenuItem>("san-menu-item")].filter(
      (item) => item instanceof SanMenuItem && !item.disabled,
    );
  }

  #openMenu(focus: "first" | "last"): void {
    const trigger = this.#trigger;
    if (!trigger || !this.isConnected || this.open) {
      return;
    }
    const [side, align] = parsePlacement(this.placement);
    this.#position.attach(trigger, side, align);
    this.showPopover();
    if (!this.open) {
      return;
    }
    this.#position.update();
    this.#roving.resetTypeahead();
    this.#openAtPointerDown = false;
    document.addEventListener("keydown", this.#handleDocumentKeydown, { capture: true });
    this.#disabledObserver = new MutationObserver(() => this.#refocusIfLost());
    this.#disabledObserver.observe(this, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["disabled"],
    });
    const items = this.#enabledItems();
    (focus === "first" ? items[0] : items.at(-1))?.focus();
  }

  /** Closes the menu and returns focus to the trigger. */
  #close(): void {
    this.hide();
    this.#trigger?.focus();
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
      previous.removeEventListener("pointerdown", this.#handleTriggerPointerDown);
      previous.removeEventListener("click", this.#handleTriggerClick);
      previous.removeEventListener("keydown", this.#handleTriggerKeydown);
      this.#unwire(previous);
    }
    this.#trigger = trigger;
    if (trigger) {
      trigger.addEventListener("pointerdown", this.#handleTriggerPointerDown);
      trigger.addEventListener("click", this.#handleTriggerClick);
      trigger.addEventListener("keydown", this.#handleTriggerKeydown);
      this.#syncTrigger();
    }
  }

  /**
   * Writes the menu button ARIA (`aria-haspopup`, `aria-expanded`, `aria-controls`): through
   * the internal hook when the trigger supports it, else as host attributes. A trigger that
   * is a custom element not yet defined is re-synced once it upgrades.
   */
  #syncTrigger(): void {
    const trigger = this.#trigger;
    if (!trigger) {
      return;
    }
    if (isPopupTriggerTarget(trigger)) {
      this.#clearHostAria(trigger);
      trigger[popupTrigger].set({ haspopup: "menu", expanded: this.open, controls: this });
      return;
    }
    trigger.setAttribute("aria-haspopup", "menu");
    trigger.setAttribute("aria-expanded", String(this.open));
    this.#hostAria.attributes = true;
    const ids = (trigger.getAttribute("aria-controls") ?? "").split(/\s+/).filter(Boolean);
    if (!ids.includes(this.id)) {
      ids.push(this.id);
      this.#hostAria.controlsId = true;
      trigger.setAttribute("aria-controls", ids.join(" "));
    }
    if (trigger.localName.includes("-") && !customElements.get(trigger.localName)) {
      void customElements.whenDefined(trigger.localName).then(() => {
        if (this.#trigger === trigger) {
          this.#syncTrigger();
        }
      });
    }
  }

  #unwire(trigger: HTMLElement): void {
    if (isPopupTriggerTarget(trigger)) {
      trigger[popupTrigger].set(null);
    }
    this.#clearHostAria(trigger);
  }

  /** Removes the host attributes this menu applied, regardless of what the trigger is now. */
  #clearHostAria(trigger: HTMLElement): void {
    if (this.#hostAria.attributes) {
      trigger.removeAttribute("aria-haspopup");
      trigger.removeAttribute("aria-expanded");
    }
    if (this.#hostAria.controlsId) {
      const ids = (trigger.getAttribute("aria-controls") ?? "")
        .split(/\s+/)
        .filter((id) => id && id !== this.id);
      if (ids.length > 0) {
        trigger.setAttribute("aria-controls", ids.join(" "));
      } else {
        trigger.removeAttribute("aria-controls");
      }
    }
    this.#hostAria = { attributes: false, controlsId: false };
  }

  /**
   * Keeps keyboard navigation alive when the highlighted item becomes disabled, is removed
   * or is replaced while open: focus moves to the enabled item at the same position (next,
   * else previous), else the menu closes and focus returns to the trigger.
   * Observed here (not in the item) so `<san-menu-item>` stays decoupled from the menu.
   */
  #refocusIfLost(): void {
    const current = this.#focusedItem;
    if (!this.open || !current) {
      return;
    }
    const removed = !this.contains(current);
    if (!removed && !current.disabled) {
      return;
    }
    const all = [...this.querySelectorAll<SanMenuItem>("san-menu-item")];
    // A removed item's position is taken by what followed it, so the search starts there.
    const index = removed ? this.#focusedIndex : all.indexOf(current);
    const nextStart = removed ? index : index + 1;
    const enabled = (item: SanMenuItem) => item instanceof SanMenuItem && !item.disabled;
    const target =
      all.slice(nextStart).find(enabled) ?? all.slice(0, index).reverse().find(enabled);
    this.#focusedItem = null;
    if (!target) {
      this.#close();
    } else if (target.hasUpdated) {
      target.focus();
    } else {
      // A new item is focusable (tabindex) only after its first update.
      void target.updateComplete.then(() => (this.open ? target.focus() : undefined));
    }
  }

  readonly #handleFocusIn = (event: FocusEvent): void => {
    const target = event.target;
    this.#focusedItem = target instanceof SanMenuItem ? target : null;
    this.#focusedIndex = this.#focusedItem
      ? [...this.querySelectorAll("san-menu-item")].indexOf(this.#focusedItem)
      : -1;
  };

  #activate(item: SanMenuItem): void {
    if (item.disabled) {
      return;
    }
    const proceed = this.dispatchEvent(
      new CustomEvent<MenuSelectDetail>("select", {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { item, value: item.value },
      }),
    );
    if (proceed) {
      this.#close();
    }
  }

  #itemFrom(event: Event): SanMenuItem | null {
    for (const target of event.composedPath()) {
      if (target === this) {
        return null;
      }
      if (target instanceof SanMenuItem) {
        return target;
      }
    }
    return null;
  }

  /** Cleans up after the popover closed (hide(), light dismiss or removal). */
  #dismissed(): void {
    this.#position.release();
    this.#disabledObserver?.disconnect();
    this.#disabledObserver = null;
    this.#focusedItem = null;
    document.removeEventListener("keydown", this.#handleDocumentKeydown, { capture: true });
  }

  readonly #handleToggle = (event: Event): void => {
    if ((event as ToggleEvent).newState === "closed") {
      this.#dismissed();
    }
    this.#syncTrigger();
  };

  readonly #handleTriggerPointerDown = (): void => {
    // Light dismiss closes the menu before the click event, so remember whether the menu was
    // open when the press began; the click then toggles it closed instead of reopening it.
    this.#openAtPointerDown = this.open;
  };

  readonly #handleTriggerClick = (event: MouseEvent): void => {
    // Only pointer clicks (detail > 0) have a preceding pointerdown; keyboard and programmatic
    // clicks (detail 0) ignore the flag. The flag is reset after every click and on open.
    const isPointerClick = event.detail > 0;
    const openedBeforePress = isPointerClick && this.#openAtPointerDown;
    const openNow = this.open;
    this.#openAtPointerDown = false;
    if (openedBeforePress || openNow) {
      this.hide();
    } else {
      this.#openMenu("first");
    }
  };

  readonly #handleTriggerKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      this.#openMenu(event.key === "ArrowDown" ? "first" : "last");
    }
  };

  readonly #handleKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Tab") {
      event.preventDefault();
      this.#close();
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    const item = this.#itemFrom(event);
    if (item) {
      event.preventDefault();
      this.#activate(item);
    }
  };

  readonly #handleClick = (event: MouseEvent): void => {
    // Keyboard activation is handled on keydown; this covers pointer and programmatic clicks.
    const item = this.#itemFrom(event);
    if (item) {
      this.#activate(item);
    }
  };

  readonly #handlePointerMove = (event: PointerEvent): void => {
    const item = this.#itemFrom(event);
    if (item && !item.disabled && document.activeElement !== item) {
      item.focus();
    }
  };

  readonly #handleMouseDown = (event: MouseEvent): void => {
    // Keeps focus on the highlighted item instead of moving it to the clicked content.
    if (this.#itemFrom(event) || event.target === this) {
      event.preventDefault();
    }
  };

  readonly #handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.open) {
      // Consumed so an enclosing dialog stays open; only the menu closes.
      event.preventDefault();
      event.stopPropagation();
      this.#close();
    }
  };
}
