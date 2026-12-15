import { css } from "lit";

/**
 * `<san-tabs>` layout. Size and orientation reach the slotted `<san-tab>` elements
 * through inherited `--_san-tabs-*` custom properties; every one is set on `:host` so
 * nested tabs never inherit an outer instance's values.
 */
export const tabsStyles = css`
  :host {
    display: block;
    --_san-tabs-height: var(--san-size-control-md);
    --_san-tabs-icon-size: var(--san-size-icon-md);
    --_san-tabs-padding-inline: var(--san-space-4);
    --_san-tabs-font-family: var(--san-type-label-md-family);
    --_san-tabs-font-size: var(--san-type-label-md-size);
    --_san-tabs-font-weight: var(--san-type-label-md-weight);
    --_san-tabs-line-height: var(--san-type-label-md-line-height);
    --_san-tabs-tracking: var(--san-type-label-md-tracking);
    --_san-tabs-tab-justify: center;
    --_san-tabs-indicator-inset-block: auto 0;
    --_san-tabs-indicator-inset-inline: 0;
    --_san-tabs-indicator-block-size: var(--san-tabs-indicator-thickness, var(--san-border-width-md));
    --_san-tabs-indicator-inline-size: auto;
    --_san-tabs-indicator-scale: 0.5 1;
  }

  :host([size="sm"]) {
    --_san-tabs-height: var(--san-size-control-sm);
    --_san-tabs-icon-size: var(--san-size-icon-sm);
    --_san-tabs-padding-inline: var(--san-space-3);
    --_san-tabs-font-family: var(--san-type-label-sm-family);
    --_san-tabs-font-size: var(--san-type-label-sm-size);
    --_san-tabs-font-weight: var(--san-type-label-sm-weight);
    --_san-tabs-line-height: var(--san-type-label-sm-line-height);
    --_san-tabs-tracking: var(--san-type-label-sm-tracking);
  }

  :host([size="lg"]) {
    --_san-tabs-height: var(--san-size-control-lg);
    --_san-tabs-icon-size: var(--san-size-icon-lg);
    --_san-tabs-padding-inline: var(--san-space-5);
    --_san-tabs-font-family: var(--san-type-label-lg-family);
    --_san-tabs-font-size: var(--san-type-label-lg-size);
    --_san-tabs-font-weight: var(--san-type-label-lg-weight);
    --_san-tabs-line-height: var(--san-type-label-lg-line-height);
    --_san-tabs-tracking: var(--san-type-label-lg-tracking);
  }

  .tablist {
    display: flex;
    gap: var(--san-tabs-gap, var(--san-space-1));
    border-block-end: var(--san-border-width-sm) solid var(--san-tabs-divider-color, var(--san-border-subtle));
    overflow-x: auto;
    overscroll-behavior-inline: contain;
    scrollbar-width: thin;
  }

  :host([orientation="vertical"]) {
    display: flex;
    align-items: flex-start;
    --_san-tabs-tab-justify: flex-start;
    --_san-tabs-indicator-inset-block: 0;
    --_san-tabs-indicator-inset-inline: auto 0;
    --_san-tabs-indicator-block-size: auto;
    --_san-tabs-indicator-inline-size: var(--san-tabs-indicator-thickness, var(--san-border-width-md));
    --_san-tabs-indicator-scale: 1 0.5;
  }

  :host([orientation="vertical"]) .tablist {
    flex-direction: column;
    flex-shrink: 0;
    border-block-end: none;
    border-inline-end: var(--san-border-width-sm) solid var(--san-tabs-divider-color, var(--san-border-subtle));
    overflow: visible;
  }

  :host([orientation="vertical"]) .panels {
    flex: 1;
    min-inline-size: 0;
    padding-inline-start: var(--san-space-4);
  }

  @media (forced-colors: active) {
    .tablist,
    :host([orientation="vertical"]) .tablist {
      border-color: CanvasText;
    }
  }
`;
