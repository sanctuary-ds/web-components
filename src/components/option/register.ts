import { defineElement } from "../../internal/register.js";
import { SanOption } from "./san-option.js";

defineElement("san-option", SanOption);

declare global {
  interface HTMLElementTagNameMap {
    "san-option": SanOption;
  }
}
