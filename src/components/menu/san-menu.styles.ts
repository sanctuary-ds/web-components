import { css } from "lit";

/** Maps the menu's tier-5 properties onto the shared panel hooks (`hostPanelStyles`). */
export const menuStyles = css`
  :host {
    --_panel-surface: var(--san-menu-background, var(--san-surface-raised-2));
    --_panel-elevation: var(--san-menu-shadow, var(--san-elevation-3));
    --_panel-border-color: var(--san-menu-border-color, var(--san-border-subtle));
    --_panel-radius: var(--san-menu-radius, var(--san-radius-md));
    --_panel-padding: var(--san-menu-padding, var(--san-space-1));
    --_panel-offset: var(--san-menu-offset, var(--san-space-1));
    --_panel-min-width: var(--san-menu-min-width, 10rem);
    --_panel-max-width: var(--san-menu-max-width, 20rem);
    --_panel-max-height: var(--san-menu-max-height, 24rem);
  }
`;
