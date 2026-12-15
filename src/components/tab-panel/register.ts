import { defineElement } from "../../internal/register.js";
import { SanTabPanel } from "./san-tab-panel.js";

defineElement("san-tab-panel", SanTabPanel);

declare global {
  interface HTMLElementTagNameMap {
    "san-tab-panel": SanTabPanel;
  }
}
