import { css } from "lit";

export const tooltipStyles = css`
  :host {
    --_offset: var(--san-tooltip-offset, var(--san-space-2));

    /* Overrides the UA [popover] defaults (centered, bordered, Canvas colors). */
    box-sizing: border-box;
    max-inline-size: var(--san-tooltip-max-width, 20rem);
    margin: 0;
    padding: var(--san-space-1) var(--san-space-2);
    overflow: visible;
    border: none;
    border-radius: var(--san-tooltip-radius, var(--san-radius-sm));
    background: var(--san-tooltip-background, var(--san-surface-inverse));
    color: var(--san-tooltip-color, var(--san-text-inverse));
    font: var(--san-type-body-sm);
    letter-spacing: var(--san-type-body-sm-tracking);
    /* A fit-content box keeps its max width once text wraps; center the lines in it. */
    text-align: center;
    text-wrap: balance;
    overflow-wrap: break-word;

    /*
     * Opacity-only fade: scaling a small box leaves its edges on fractional pixels while
     * composited, and they visibly snap when the transition ends or starts.
     * Exit state; @starting-style below provides the entry state.
     */
    opacity: 0;
    transition-property: opacity, display, overlay;
    transition-duration: var(--san-duration-fast);
    transition-timing-function: var(--san-ease-exit);
    transition-behavior: allow-discrete;
  }

  :host(:popover-open) {
    opacity: 1;
    transition-timing-function: var(--san-ease-enter);
  }

  @starting-style {
    :host(:popover-open) {
      opacity: 0;
    }
  }

  /* Gap on the side facing the anchor (flipped along with position-try-fallbacks). */
  :host(:state(side-top)) {
    margin-bottom: var(--_offset);
  }

  :host(:state(side-bottom)) {
    margin-top: var(--_offset);
  }

  :host(:state(side-left)) {
    margin-right: var(--_offset);
  }

  :host(:state(side-right)) {
    margin-left: var(--_offset);
  }

  :host(:state(anchored)) {
    inset: auto;
    position-try-fallbacks: flip-block;
  }

  :host(:state(anchored):state(side-top)) {
    position-area: top;
    justify-self: anchor-center;
  }

  :host(:state(anchored):state(side-bottom)) {
    position-area: bottom;
    justify-self: anchor-center;
  }

  :host(:state(anchored):state(side-left)) {
    position-area: left;
    align-self: anchor-center;
    position-try-fallbacks: flip-inline;
  }

  :host(:state(anchored):state(side-right)) {
    position-area: right;
    align-self: anchor-center;
    position-try-fallbacks: flip-inline;
  }

  :host(:state(fallback)) {
    inset: auto;
    top: var(--_y, 0px);
    left: var(--_x, 0px);
  }

  @media (forced-colors: active) {
    :host {
      border: var(--san-border-width-sm, 1px) solid CanvasText;
      background: Canvas;
      color: CanvasText;
    }
  }
`;
