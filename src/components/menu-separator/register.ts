import { defineElement } from "../../internal/register.js";
import { SanMenuSeparator } from "./san-menu-separator.js";

defineElement("san-menu-separator", SanMenuSeparator);

declare global {
  interface HTMLElementTagNameMap {
    "san-menu-separator": SanMenuSeparator;
  }
}
