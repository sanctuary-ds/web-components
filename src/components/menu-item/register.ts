import { defineElement } from "../../internal/register.js";
import { SanMenuItem } from "./san-menu-item.js";

defineElement("san-menu-item", SanMenuItem);

declare global {
  interface HTMLElementTagNameMap {
    "san-menu-item": SanMenuItem;
  }
}
