import { type CSSResultGroup, html, type PropertyDeclarations, type PropertyValues } from "lit";
import { supportsInternalsAria } from "../../internal/aria.js";
import { panelItemStyles } from "../../internal/panel.styles.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { hostStateLayerStyles } from "../../internal/state-layer.styles.js";
import { resetStyles } from "../../styles/reset.js";
import { menuItemStyles } from "./san-menu-item.styles.js";

/**
 * An action inside `<san-menu>`. Activating it makes the menu dispatch `select` with its
 * `value`. Focus, highlight and keyboard handling are managed by the parent `<san-menu>`.
 *
 * @tagname san-menu-item
 * @summary Action item of a `<san-menu>`.
 *
 * @slot - Item label. Typeahead matches its text.
 * @slot start - Content before the label, such as an icon.
 * @slot end - Content after the label, such as a keyboard shortcut hint.
 *
 * @csspart label - Container of the default slot.
 *
 * @cssprop [--san-menu-item-height=var(--san-size-control-md)] - Minimum block size.
 * @cssprop [--san-menu-item-radius=var(--san-radius-sm)] - Corner radius of the highlight.
 * @cssprop [--san-menu-item-icon-size=var(--san-size-icon-sm)] - Size of `start`/`end` icons (`<svg>` and `<img>`).
 */
export class SanMenuItem extends SanctuaryElement {
  static override styles: CSSResultGroup = [
    resetStyles,
    hostStateLayerStyles,
    panelItemStyles,
    menuItemStyles,
  ];

  static override properties: PropertyDeclarations = {
    value: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** Value reported in the menu's `select` event detail. */
  declare value: string;

  /** Prevents activation; disabled items are skipped by keyboard navigation and typeahead. */
  declare disabled: boolean;

  constructor() {
    super();
    this.value = "";
    this.disabled = false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("focus", this.#handleFocus);
    this.addEventListener("blur", this.#handleBlur);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("focus", this.#handleFocus);
    this.removeEventListener("blur", this.#handleBlur);
    this.setCustomState("highlighted", false);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated || changed.has("disabled")) {
      this.#syncSemantics();
    }
  }

  #syncSemantics(): void {
    // Enabled items are programmatically focusable; the menu moves focus between them.
    if (this.disabled) {
      this.removeAttribute("tabindex");
      this.blur();
    } else {
      this.tabIndex = -1;
    }
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "menuitem";
      this.internals.ariaDisabled = this.disabled ? "true" : null;
      return;
    }
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "menuitem");
    }
    if (this.disabled) {
      this.setAttribute("aria-disabled", "true");
    } else {
      this.removeAttribute("aria-disabled");
    }
  }

  readonly #handleFocus = (): void => {
    this.setCustomState("highlighted", true);
  };

  readonly #handleBlur = (): void => {
    this.setCustomState("highlighted", false);
  };

  protected override render() {
    return html`
      <slot name="start"></slot>
      <span part="label" class="label"><slot></slot></span>
      <slot name="end"></slot>
    `;
  }
}
