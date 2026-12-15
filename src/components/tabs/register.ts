import "../tab/register.js";
import "../tab-panel/register.js";
import { defineElement } from "../../internal/register.js";
import { SanTabs } from "./san-tabs.js";

defineElement("san-tabs", SanTabs);

declare global {
  interface HTMLElementTagNameMap {
    "san-tabs": SanTabs;
  }
}
