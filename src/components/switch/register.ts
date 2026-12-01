import { defineElement } from "../../internal/register.js";
import { SanSwitch } from "./san-switch.js";

defineElement("san-switch", SanSwitch);

declare global {
  interface HTMLElementTagNameMap {
    "san-switch": SanSwitch;
  }
}
