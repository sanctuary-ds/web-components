import "../chip/register.js";
import "../option/register.js";
import { defineElement } from "../../internal/register.js";
import { SanCombobox } from "./san-combobox.js";

defineElement("san-combobox", SanCombobox);

declare global {
  interface HTMLElementTagNameMap {
    "san-combobox": SanCombobox;
  }
}
