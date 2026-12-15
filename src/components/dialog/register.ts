import { defineElement } from "../../internal/register.js";
import { SanDialog } from "./san-dialog.js";

defineElement("san-dialog", SanDialog);

declare global {
  interface HTMLElementTagNameMap {
    "san-dialog": SanDialog;
  }
}
