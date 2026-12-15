import { type CSSResultGroup, html, type PropertyDeclarations } from "lit";
import { supportsInternalsAria } from "../../internal/aria.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { tabPanelStyles } from "./san-tab-panel.styles.js";

/**
 * Content panel inside `<san-tabs>`, shown while the `<san-tab>` with the same
 * `value` is selected. Visibility (`hidden`), `tabindex` and `aria-labelledby` are
 * managed by the parent `<san-tabs>`. To load content lazily, listen to `change`
 * on `<san-tabs>`.
 *
 * @tagname san-tab-panel
 * @summary Tab panel of a `<san-tabs>`, linked to its tab by `value`.
 *
 * @slot - Panel content.
 *
 * @cssprop [--san-tab-panel-padding=var(--san-space-4) 0] - Panel padding.
 */
export class SanTabPanel extends SanctuaryElement {
  static override styles: CSSResultGroup = [resetStyles, focusStyles, tabPanelStyles];

  static override properties: PropertyDeclarations = {
    value: { type: String, reflect: true },
  };

  /** Identifier matching the `value` of the `<san-tab>` that controls this panel. Required. */
  declare value: string;

  constructor() {
    super();
    this.value = "";
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "tabpanel";
    } else if (!this.hasAttribute("role")) {
      this.setAttribute("role", "tabpanel");
    }
  }

  protected override render() {
    return html`<slot></slot>`;
  }
}
