import { css } from "lit";

export const menuStyles = css`
  :host {
    --_offset: var(--san-menu-offset, var(--san-space-1));

    /* Overrides the UA [popover] defaults (centered, Canvas colors). */
    box-sizing: border-box;
    min-inline-size: var(--san-menu-min-width, 10rem);
    max-inline-size: var(--san-menu-max-width, 20rem);
    max-block-size: var(--san-menu-max-height, 24rem);
    margin: 0;
    padding: var(--san-menu-padding, var(--san-space-1));
    overflow: auto;
    overscroll-behavior: contain;
    border: var(--san-border-width-sm, 1px) solid
      var(--san-menu-border-color, var(--san-border-subtle));
    border-radius: var(--san-menu-radius, var(--san-radius-md));
    background: var(--san-menu-background, var(--san-surface-raised-2));
    box-shadow: var(--san-menu-shadow, var(--san-elevation-3));
    color: var(--san-text);
    font: var(--san-type-body-md);

    /* Opacity-only fade (see <san-tooltip>): exit state; @starting-style gives the entry. */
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

  /* Gap on the side facing the trigger (flipped along with position-try-fallbacks). */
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
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
  }

  :host(:state(anchored):state(side-left)),
  :host(:state(anchored):state(side-right)) {
    position-try-fallbacks: flip-inline, flip-block, flip-block flip-inline;
  }

  :host(:state(anchored):state(side-top):state(align-center)) {
    position-area: top;
    justify-self: anchor-center;
  }

  :host(:state(anchored):state(side-top):state(align-left)) {
    position-area: top span-right;
  }

  :host(:state(anchored):state(side-top):state(align-right)) {
    position-area: top span-left;
  }

  :host(:state(anchored):state(side-bottom):state(align-center)) {
    position-area: bottom;
    justify-self: anchor-center;
  }

  :host(:state(anchored):state(side-bottom):state(align-left)) {
    position-area: bottom span-right;
  }

  :host(:state(anchored):state(side-bottom):state(align-right)) {
    position-area: bottom span-left;
  }

  :host(:state(anchored):state(side-left):state(align-center)) {
    position-area: left;
    align-self: anchor-center;
  }

  :host(:state(anchored):state(side-left):state(align-top)) {
    position-area: left span-bottom;
  }

  :host(:state(anchored):state(side-left):state(align-bottom)) {
    position-area: left span-top;
  }

  :host(:state(anchored):state(side-right):state(align-center)) {
    position-area: right;
    align-self: anchor-center;
  }

  :host(:state(anchored):state(side-right):state(align-top)) {
    position-area: right span-bottom;
  }

  :host(:state(anchored):state(side-right):state(align-bottom)) {
    position-area: right span-top;
  }

  :host(:state(fallback)) {
    inset: auto;
    top: var(--_y, 0px);
    left: var(--_x, 0px);
  }

  @media (prefers-reduced-motion: reduce) {
    :host {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    :host {
      border-color: CanvasText;
      background: Canvas;
      color: CanvasText;
      box-shadow: none;
    }
  }
`;
