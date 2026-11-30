import { defineElement } from "../../internal/register.js";
import { SanTextarea } from "./san-textarea.js";

defineElement("san-textarea", SanTextarea);

declare global {
  interface HTMLElementTagNameMap {
    "san-textarea": SanTextarea;
  }
}
