import { css } from "lit";

/**
 * `<san-tab>` styles. Size and orientation come from custom properties inherited
 * from `<san-tabs>` (`--_san-tabs-*`), so the parent never pushes them per tab.
 */
export const tabStyles = css`
  :host {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: var(--_san-tabs-tab-justify, center);
    flex-shrink: 0;
    min-block-size: var(--_san-tabs-height, var(--san-size-control-md));
    padding-inline: var(--_san-tabs-padding-inline, var(--san-space-4));
    color: var(--san-text-muted);
    font-family: var(--_san-tabs-font-family, var(--san-type-label-md-family));
    font-size: var(--_san-tabs-font-size, var(--san-type-label-md-size));
    font-weight: var(--_san-tabs-font-weight, var(--san-type-label-md-weight));
    line-height: var(--_san-tabs-line-height, var(--san-type-label-md-line-height));
    letter-spacing: var(--_san-tabs-tracking, var(--san-type-label-md-tracking));
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    border-radius: var(--san-radius-sm);
    transition: color var(--san-duration-fast) var(--san-ease-standard);
  }

  /* Neutral hover state layer, as in the button family. */
  :host::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background-color: transparent;
    pointer-events: none;
    transition: background-color var(--san-duration-fast) var(--san-ease-standard);
  }

  /* Excludes [selected]: this selector outranks :host([selected]) and would drop the accent. */
  :host(:not([disabled]):not([selected]):hover) {
    color: var(--san-text);
  }

  :host(:not([disabled]):hover)::before {
    background-color: var(--san-state-layer-hover);
  }

  :host(:not([disabled]):active)::before {
    background-color: var(--san-state-layer-pressed);
  }

  :host([selected]) {
    color: var(--san-accent-text);
  }

  :host([disabled]) {
    color: var(--san-text-disabled);
    cursor: not-allowed;
  }

  :host(:focus-visible) {
    outline: var(--san-focus-ring, 0.125rem solid currentColor);
    outline-offset: calc(-1 * var(--san-focus-ring-width, 0.125rem));
  }

  .label {
    display: inline-flex;
    align-items: center;
    gap: var(--san-space-2);
  }

  ::slotted([slot="start"]),
  ::slotted([slot="end"]) {
    flex-shrink: 0;
  }

  /* Only icons get a fixed box; counters and other content keep their own size. */
  ::slotted(:is(svg, img)[slot="start"]),
  ::slotted(:is(svg, img)[slot="end"]) {
    inline-size: var(--san-tab-icon-size, var(--_san-tabs-icon-size, var(--san-size-icon-md)));
    block-size: var(--san-tab-icon-size, var(--_san-tabs-icon-size, var(--san-size-icon-md)));
  }

  /*
   * Per-tab indicator: no layout measurement. Horizontal tablists draw it on the
   * block-end edge, vertical ones on the inline-end edge (logical, so RTL follows).
   */
  .indicator {
    position: absolute;
    inset-block: var(--_san-tabs-indicator-inset-block, auto 0);
    inset-inline: var(--_san-tabs-indicator-inset-inline, 0);
    block-size: var(--_san-tabs-indicator-block-size, var(--san-tabs-indicator-thickness, var(--san-border-width-md)));
    inline-size: var(--_san-tabs-indicator-inline-size, auto);
    background-color: var(--san-tabs-indicator-color, var(--san-accent));
    border-radius: var(--san-radius-full);
    opacity: 0;
    scale: var(--_san-tabs-indicator-scale, 0.5 1);
    transition:
      opacity var(--san-duration-base) var(--san-ease-standard),
      scale var(--san-duration-base) var(--san-ease-standard);
    pointer-events: none;
  }

  :host([selected]) .indicator {
    opacity: 1;
    scale: 1;
  }

  @media (forced-colors: active) {
    :host([selected]) {
      color: Highlight;
    }

    :host([disabled]) {
      color: GrayText;
    }

    .indicator {
      forced-color-adjust: none;
      background-color: Highlight;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    :host,
    :host::before,
    .indicator {
      transition: none;
    }
  }
`;
