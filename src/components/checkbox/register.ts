import { defineElement } from "../../internal/register.js";
import { SanCheckbox } from "./san-checkbox.js";

defineElement("san-checkbox", SanCheckbox);

declare global {
  interface HTMLElementTagNameMap {
    "san-checkbox": SanCheckbox;
  }
}
