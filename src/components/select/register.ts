import "../option/register.js";
import { defineElement } from "../../internal/register.js";
import { SanSelect } from "./san-select.js";

defineElement("san-select", SanSelect);

declare global {
  interface HTMLElementTagNameMap {
    "san-select": SanSelect;
  }
}
