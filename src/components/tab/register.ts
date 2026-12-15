import { defineElement } from "../../internal/register.js";
import { SanTab } from "./san-tab.js";

defineElement("san-tab", SanTab);

declare global {
  interface HTMLElementTagNameMap {
    "san-tab": SanTab;
  }
}
