import {
  type CSSResultGroup,
  html,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
} from "lit";
import { supportsInternalsAria } from "../../internal/aria.js";
import { panelItemStyles } from "../../internal/panel.styles.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { hostStateLayerStyles } from "../../internal/state-layer.styles.js";
import { resetStyles } from "../../styles/reset.js";
import { optionStyles } from "./san-option.styles.js";

const defaultSelected = new WeakMap<SanOption, boolean>();

/**
 * Whether `option` had the `selected` attribute when it first connected: the state a form
 * reset restores. Internal to `<san-select>`; not part of the public API.
 *
 * @internal
 */
export function isDefaultSelected(option: SanOption): boolean {
  return defaultSelected.get(option) ?? option.hasAttribute("selected");
}

/**
 * An option of `<san-select>` or `<san-combobox>`. Selection, focus, highlight and keyboard handling are
 * managed by the parent select; the option reports its current `selected` state and shows a
 * check mark when selected.
 *
 * @tagname san-option
 * @summary Selectable option of a `<san-select>` or `<san-combobox>`.
 *
 * @slot - Option label. Typeahead and the select's trigger use its text.
 * @slot start - Content before the label, such as an icon.
 *
 * @csspart label - Container of the default slot.
 * @csspart check - Check mark shown while the option is selected.
 *
 * @cssprop [--san-option-height=var(--san-size-control-md)] - Minimum block size.
 * @cssprop [--san-option-radius=var(--san-radius-sm)] - Corner radius of the highlight.
 * @cssprop [--san-option-icon-size=var(--san-size-icon-sm)] - Size of `start` icons (`<svg>` and `<img>`) and the check mark.
 */
export class SanOption extends SanctuaryElement {
  static override styles: CSSResultGroup = [
    resetStyles,
    hostStateLayerStyles,
    panelItemStyles,
    optionStyles,
  ];

  static override properties: PropertyDeclarations = {
    value: { type: String, reflect: true, noAccessor: true },
    disabled: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
  };

  /** Prevents selection; disabled options are skipped by keyboard navigation and typeahead. */
  declare disabled: boolean;

  /**
   * Whether the option is currently selected. The attribute present at first connection is
   * the state a form reset restores.
   */
  declare selected: boolean;

  #value: string | null = null;
  #focused = false;
  #highlighted = false;

  constructor() {
    super();
    this.disabled = false;
    this.selected = false;
  }

  /** Value submitted when selected; defaults to the trimmed text of the option. */
  get value(): string {
    return this.#value ?? this.label;
  }

  set value(value: string | null) {
    const previous = this.#value;
    this.#value = value;
    this.requestUpdate("value", previous);
  }

  /** Text of the option (its default slot content, without `start` content). */
  get label(): string {
    let text = "";
    for (const node of this.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        text += node.textContent ?? "";
      } else if (node instanceof Element && !node.hasAttribute("slot")) {
        text += node.textContent ?? "";
      }
    }
    return text.trim();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!defaultSelected.has(this)) {
      defaultSelected.set(this, this.hasAttribute("selected"));
    }
    this.addEventListener("focus", this.#handleFocus);
    this.addEventListener("blur", this.#handleBlur);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("focus", this.#handleFocus);
    this.removeEventListener("blur", this.#handleBlur);
    this.#focused = false;
    this.#highlighted = false;
    this.setCustomState("highlighted", false);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated || changed.has("disabled") || changed.has("selected")) {
      this.#syncSemantics();
    }
  }

  #syncSemantics(): void {
    // Enabled options are programmatically focusable; the select moves focus between them.
    if (this.disabled) {
      this.removeAttribute("tabindex");
      this.blur();
    } else {
      this.tabIndex = -1;
    }
    this.setCustomState("selected", this.selected);
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "option";
      this.internals.ariaSelected = this.selected ? "true" : "false";
      this.internals.ariaDisabled = this.disabled ? "true" : null;
      return;
    }
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "option");
    }
    this.setAttribute("aria-selected", this.selected ? "true" : "false");
    if (this.disabled) {
      this.setAttribute("aria-disabled", "true");
    } else {
      this.removeAttribute("aria-disabled");
    }
  }

  /**
   * Shows or clears `:state(highlighted)` without moving focus, for parents that keep focus
   * elsewhere and point at the option instead (`<san-combobox>`'s active option).
   */
  highlight(active: boolean): void {
    this.#highlighted = active;
    this.setCustomState("highlighted", active || this.#focused);
  }

  readonly #handleFocus = (): void => {
    this.#focused = true;
    this.setCustomState("highlighted", true);
  };

  readonly #handleBlur = (): void => {
    this.#focused = false;
    this.setCustomState("highlighted", this.#highlighted);
  };

  protected override render() {
    return html`
      <slot name="start"></slot>
      <span part="label" class="label"><slot></slot></span>
      <span part="check" class="check" aria-hidden="true">${svg`<svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"></path></svg>`}</span>
    `;
  }
}
