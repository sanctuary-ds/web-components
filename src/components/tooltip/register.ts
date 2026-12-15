import { defineElement } from "../../internal/register.js";
import { SanTooltip } from "./san-tooltip.js";

defineElement("san-tooltip", SanTooltip);

declare global {
  interface HTMLElementTagNameMap {
    "san-tooltip": SanTooltip;
  }
}
