import { defineElement } from "../../internal/register.js";
import { SanTextField } from "./san-text-field.js";

defineElement("san-text-field", SanTextField);

declare global {
  interface HTMLElementTagNameMap {
    "san-text-field": SanTextField;
  }
}
