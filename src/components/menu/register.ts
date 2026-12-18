import "../menu-item/register.js";
import "../menu-separator/register.js";
import { defineElement } from "../../internal/register.js";
import { SanMenu } from "./san-menu.js";

defineElement("san-menu", SanMenu);

declare global {
  interface HTMLElementTagNameMap {
    "san-menu": SanMenu;
  }
}
