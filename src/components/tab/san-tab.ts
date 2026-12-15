import { type CSSResultGroup, html, type PropertyDeclarations, type PropertyValues } from "lit";
import { supportsInternalsAria } from "../../internal/aria.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { hostStateLayerStyles } from "../../internal/state-layer.styles.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { tabStyles } from "./san-tab.styles.js";

/**
 * A single tab inside `<san-tabs>`. Place it in the `tab` slot and give it the same
 * `value` as the `<san-tab-panel>` it controls. Selection, tab stop and the
 * `aria-controls` reference are managed by the parent `<san-tabs>`.
 *
 * @tagname san-tab
 * @summary Tab of a `<san-tabs>` tablist, linked to its panel by `value`.
 *
 * @slot - Tab label.
 * @slot start - Content before the label, such as an icon.
 * @slot end - Content after the label, such as a badge.
 *
 * @csspart label - Inline container of the start, label and end slots.
 * @csspart indicator - Active-tab indicator bar, visible only while selected.
 *
 * @cssprop [--san-tabs-indicator-color=var(--san-accent)] - Indicator color (set on `<san-tabs>` or the tab).
 * @cssprop [--san-tabs-indicator-thickness=var(--san-border-width-md)] - Indicator thickness.
 * @cssprop [--san-tab-icon-size=var(--san-size-icon-md)] - Size of `start`/`end` icons (`<svg>` and `<img>`; other content keeps its own size); defaults follow the `<san-tabs>` size (sm, md, lg).
 */
export class SanTab extends SanctuaryElement {
  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    hostStateLayerStyles,
    tabStyles,
  ];

  static override properties: PropertyDeclarations = {
    value: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
  };

  /** Identifier matching the `value` of the `<san-tab-panel>` this tab controls. Required. */
  declare value: string;

  /** Prevents selection; disabled tabs are skipped by arrow-key navigation. */
  declare disabled: boolean;

  /** Whether this tab is the active one. Managed by `<san-tabs>`; do not set it directly. */
  declare selected: boolean;

  constructor() {
    super();
    this.value = "";
    this.disabled = false;
    this.selected = false;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (!this.hasUpdated || changed.has("selected") || changed.has("disabled")) {
      this.#syncSemantics();
    }
  }

  #syncSemantics(): void {
    const selected = this.selected ? "true" : "false";
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "tab";
      this.internals.ariaSelected = selected;
      this.internals.ariaDisabled = this.disabled ? "true" : null;
      return;
    }
    if (!this.hasAttribute("role")) {
      this.setAttribute("role", "tab");
    }
    this.setAttribute("aria-selected", selected);
    if (this.disabled) {
      this.setAttribute("aria-disabled", "true");
    } else {
      this.removeAttribute("aria-disabled");
    }
  }

  protected override render() {
    return html`
      <span part="label" class="label">
        <slot name="start"></slot>
        <slot></slot>
        <slot name="end"></slot>
      </span>
      <span part="indicator" class="indicator" aria-hidden="true"></span>
    `;
  }
}
