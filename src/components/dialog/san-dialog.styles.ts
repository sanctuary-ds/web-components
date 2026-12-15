import { css } from "lit";

export const dialogStyles = css`
  :host {
    display: contents;
    --_size-width: 32rem;
  }

  :host([size="sm"]) {
    --_size-width: 24rem;
  }

  :host([size="lg"]) {
    --_size-width: 48rem;
  }

  .dialog {
    --_padding: var(--san-dialog-padding, var(--san-space-6));
    --_inline-margin: var(--san-space-4);
    --_close-size: var(--san-size-control-sm);
    --_offset: var(--san-space-2);
    --_scale: 0.96;

    /*
     * Layout and placement live outside [open]: on close, [open] and :modal drop at once
     * while display/overlay keep the panel rendered for the exit transition.
     */
    position: fixed;
    inset: 0;
    flex-direction: column;
    box-sizing: border-box;
    inline-size: min(
      var(--san-dialog-width, var(--_size-width)),
      calc(100dvw - 2 * var(--_inline-margin))
    );
    max-inline-size: none;
    max-block-size: var(--san-dialog-max-height, calc(100dvh - 2 * var(--san-space-8)));
    margin: auto;
    padding: 0;
    overflow: hidden;
    border: var(--san-border-width-sm) solid var(--san-border-subtle);
    border-radius: var(--san-dialog-radius, var(--san-radius-xl));
    background: var(--san-dialog-surface, var(--san-surface-raised-3));
    box-shadow: var(--san-dialog-elevation, var(--san-elevation-5));
    color: var(--san-text);
    font: var(--san-type-body-md);
    letter-spacing: var(--san-type-body-md-tracking);

    /* Exit state; @starting-style below provides the entry state. */
    opacity: 0;
    scale: var(--_scale);
    translate: 0 var(--_offset);
    transition-property: opacity, scale, translate, display, overlay;
    transition-duration: var(--san-duration-fast);
    transition-timing-function: var(--san-ease-exit);
    transition-behavior: allow-discrete;
  }

  .dialog[open] {
    display: flex;
    opacity: 1;
    scale: 1;
    translate: 0 0;
    transition-duration: var(--san-duration-base);
    transition-timing-function: var(--san-ease-enter);
  }

  @starting-style {
    .dialog[open] {
      opacity: 0;
      scale: var(--_scale);
      translate: 0 var(--_offset);
    }
  }

  .dialog:focus-visible {
    /* Focused only as a last resort when nothing inside is focusable. */
    outline: none;
  }

  .dialog::backdrop {
    background: var(--san-dialog-backdrop, var(--san-scrim));
    opacity: 0;
    transition-property: opacity, display, overlay;
    transition-duration: var(--san-duration-fast);
    transition-timing-function: var(--san-ease-exit);
    transition-behavior: allow-discrete;
  }

  .dialog[open]::backdrop {
    opacity: 1;
    transition-duration: var(--san-duration-base);
    transition-timing-function: var(--san-ease-enter);
  }

  @starting-style {
    .dialog[open]::backdrop {
      opacity: 0;
    }
  }

  .header {
    flex: none;
    min-block-size: calc(var(--san-space-3) + var(--_close-size));
    padding: var(--_padding) var(--_padding) var(--san-space-2);
  }

  :host(:not([hide-close-button])) .header {
    padding-inline-end: calc(var(--san-space-3) + var(--_close-size) + var(--san-space-2));
  }

  :host([hide-close-button]) .header:has(> .heading[hidden]) {
    display: none;
  }

  .heading {
    margin: 0;
    color: var(--san-text);
    font: var(--san-type-headline-sm);
    letter-spacing: var(--san-type-headline-sm-tracking);
    text-wrap: balance;
  }

  .body {
    flex: 1 1 auto;
    min-block-size: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--san-space-2) var(--_padding);
  }

  .body--last {
    padding-block-end: var(--_padding);
  }

  :host([hide-close-button]) .header:has(> .heading[hidden]) + .body {
    padding-block-start: var(--_padding);
  }

  .footer {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--san-space-2);
    padding: var(--san-space-4) var(--_padding) var(--_padding);
  }

  .footer[hidden] {
    display: none;
  }

  .close {
    position: absolute;
    inset-block-start: var(--san-space-3);
    inset-inline-end: var(--san-space-3);
    display: inline-grid;
    place-items: center;
    inline-size: var(--_close-size);
    block-size: var(--_close-size);
    padding: 0;
    border: none;
    border-radius: var(--san-radius-full);
    background-color: transparent;
    color: var(--san-text-muted);
    cursor: pointer;
    transition:
      background-color var(--san-duration-fast) var(--san-ease-standard),
      color var(--san-duration-fast) var(--san-ease-standard);
  }

  .close svg {
    inline-size: var(--san-size-icon-sm);
    block-size: var(--san-size-icon-sm);
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-width: 2;
  }

  @media (hover: hover) {
    .close:hover {
      background-color: var(--san-state-layer-hover);
      color: var(--san-text);
    }
  }

  .close:active {
    background-color: var(--san-state-layer-pressed);
  }

  @media (prefers-reduced-motion: reduce) {
    .dialog {
      transition-property: opacity, display, overlay;
    }
  }

  @media (forced-colors: active) {
    .dialog {
      border-color: CanvasText;
    }

    .close {
      border: var(--san-border-width-sm) solid ButtonText;
      color: ButtonText;
    }
  }
`;
