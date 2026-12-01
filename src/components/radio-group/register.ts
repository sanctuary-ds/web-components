import "../radio/register.js";
import { defineElement } from "../../internal/register.js";
import { SanRadioGroup } from "./san-radio-group.js";

defineElement("san-radio-group", SanRadioGroup);

declare global {
  interface HTMLElementTagNameMap {
    "san-radio-group": SanRadioGroup;
  }
}
