import { css } from "lit";

export const menuItemStyles = css`
  :host {
    --_icon-size: var(--san-menu-item-icon-size, var(--san-size-icon-sm));

    position: relative;
    display: flex;
    align-items: center;
    gap: var(--san-space-2);
    box-sizing: border-box;
    min-block-size: var(--san-menu-item-height, var(--san-size-control-md));
    padding-block: var(--san-space-1);
    padding-inline: var(--san-space-3);
    border-radius: var(--san-menu-item-radius, var(--san-radius-sm));
    color: var(--san-text);
    font: var(--san-type-body-md);
    letter-spacing: var(--san-type-body-md-tracking);
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  :host(:focus) {
    outline: none;
  }

  :host(:focus-visible) {
    outline: var(--san-focus-ring, 0.125rem solid currentColor);
    outline-offset: calc(-1 * var(--san-focus-ring-width, 0.125rem));
  }

  :host([disabled]) {
    color: var(--san-text-disabled);
    cursor: default;
  }

  .label {
    flex: 1 1 auto;
    min-inline-size: 0;
  }

  ::slotted([slot="end"]) {
    color: var(--san-text-muted);
    font: var(--san-type-label-sm);
    letter-spacing: var(--san-type-label-sm-tracking);
  }

  :host([disabled]) ::slotted([slot="end"]) {
    color: inherit;
  }

  ::slotted(svg),
  ::slotted(img) {
    flex: none;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
  }

  @media (forced-colors: active) {
    :host([disabled]) {
      color: GrayText;
    }

    :host(:focus-visible) {
      outline-color: Highlight;
    }
  }
`;
