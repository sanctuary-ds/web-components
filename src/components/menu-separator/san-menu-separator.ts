import { type CSSResultGroup, css } from "lit";
import { supportsInternalsAria } from "../../internal/aria.js";
import { SanctuaryElement } from "../../internal/sanctuary-element.js";

/**
 * A horizontal rule between groups of `<san-menu-item>` elements. It is not focusable.
 *
 * @tagname san-menu-separator
 * @summary Separator between groups of menu items.
 *
 * @cssprop [--san-menu-separator-color=var(--san-border-subtle)] - Rule color.
 */
export class SanMenuSeparator extends SanctuaryElement {
  static override styles: CSSResultGroup = css`
    :host {
      display: block;
      block-size: var(--san-border-width-sm, 1px);
      margin-block: var(--san-space-1);
      background: var(--san-menu-separator-color, var(--san-border-subtle));
    }

    @media (forced-colors: active) {
      :host {
        background: CanvasText;
      }
    }
  `;

  override connectedCallback(): void {
    super.connectedCallback();
    if (supportsInternalsAria && this.internals) {
      this.internals.role = "separator";
    } else if (!this.hasAttribute("role")) {
      this.setAttribute("role", "separator");
    }
  }
}
