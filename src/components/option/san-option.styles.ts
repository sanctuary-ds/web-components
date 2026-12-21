import { css } from "lit";

/** Maps the option's tier-5 properties onto the shared panel item hooks (`panelItemStyles`). */
export const optionStyles = css`
  :host {
    --_panel-item-height: var(--san-option-height, var(--san-size-control-md));
    --_panel-item-radius: var(--san-option-radius, var(--san-radius-sm));
    --_panel-item-icon-size: var(--san-option-icon-size, var(--san-size-icon-sm));
  }

  .check {
    flex: none;
    display: inline-flex;
    inline-size: var(--_panel-item-icon-size);
    block-size: var(--_panel-item-icon-size);
    color: var(--san-accent-text, currentColor);
    /* Space stays reserved so the label does not move when the selection changes. */
    visibility: hidden;
  }

  :host([selected]) .check {
    visibility: visible;
  }

  .check svg {
    inline-size: 100%;
    block-size: 100%;
  }

  :host([disabled]) .check {
    color: inherit;
  }

  @media (forced-colors: active) {
    .check {
      color: inherit;
    }
  }
`;
