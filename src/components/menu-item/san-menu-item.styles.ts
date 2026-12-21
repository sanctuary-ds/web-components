import { css } from "lit";

/** Maps the menu item's tier-5 properties onto the shared panel item hooks (`panelItemStyles`). */
export const menuItemStyles = css`
  :host {
    --_panel-item-height: var(--san-menu-item-height, var(--san-size-control-md));
    --_panel-item-radius: var(--san-menu-item-radius, var(--san-radius-sm));
    --_panel-item-icon-size: var(--san-menu-item-icon-size, var(--san-size-icon-sm));
  }
`;
