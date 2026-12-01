import { defineElement } from "../../internal/register.js";
import { SanRadio } from "./san-radio.js";

defineElement("san-radio", SanRadio);

declare global {
  interface HTMLElementTagNameMap {
    "san-radio": SanRadio;
  }
}
