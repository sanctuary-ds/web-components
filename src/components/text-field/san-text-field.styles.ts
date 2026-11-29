import { css } from "lit";

export const textFieldStyles = css`
  :host {
    --_field-bg: var(--san-text-field-bg, var(--san-surface));
    --_field-border: var(--san-text-field-border, var(--san-border-strong));
    --_field-border-hover: var(--san-text-field-border-hover, var(--san-text-muted));
    --_field-border-focus: var(--san-text-field-border-focus, var(--san-accent));
    --_field-fg: var(--san-text-field-fg, var(--san-text));
    --_field-label-color: var(--san-text-field-label-color, var(--san-text));
    --_field-height: var(--san-text-field-height, var(--_size-height));
    --_field-radius: var(--san-text-field-radius, var(--_size-radius));
    --_field-padding-inline: var(--san-text-field-padding-inline, var(--_size-padding-inline));
    --_field-gap: var(--san-text-field-gap, var(--_size-gap));
    --_field-font: var(--san-text-field-font, var(--_size-font));
    --_field-tracking: var(--_size-tracking);
    --_field-label-font: var(--san-text-field-label-font, var(--_size-label-font));
    --_field-label-tracking: var(--_size-label-tracking);
    --_field-icon-size: var(--san-text-field-icon-size, var(--_size-icon-size));
  }

  :host([variant="filled"]) {
    --_field-bg: var(--san-text-field-bg, var(--san-surface-sunken));
    --_field-border: var(--san-text-field-border, var(--san-border-subtle));
    --_field-border-hover: var(--san-text-field-border-hover, var(--san-border-strong));
  }

  .native-control {
    flex: 1 1 auto;
    min-inline-size: 0;
    inline-size: 100%;
    block-size: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    caret-color: var(--san-accent);
  }

  .native-control:focus,
  .native-control:focus-visible {
    outline: none;
  }

  .native-control::placeholder {
    color: var(--san-text-field-placeholder-color, var(--san-text-subtle));
    opacity: 1;
  }

  .native-control::selection {
    background: var(--san-selection-bg);
    color: var(--san-selection-fg);
  }

  .native-control::-webkit-search-cancel-button,
  .native-control::-webkit-search-decoration {
    appearance: none;
  }

  .native-control:disabled {
    color: var(--san-text-disabled);
    cursor: not-allowed;
  }

  .native-control:disabled::placeholder {
    color: var(--san-text-disabled);
  }

  :host(:state(user-invalid)) .native-control,
  :host(:state(error)) .native-control {
    caret-color: var(--san-danger);
  }

  .action-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    inline-size: var(--san-size-control-xs);
    block-size: var(--san-size-control-xs);
    padding: 0;
    border: 0;
    border-radius: var(--san-radius-sm);
    background: transparent;
    color: var(--san-text-muted);
    cursor: pointer;
    transition:
      background-color var(--san-duration-instant) var(--san-ease-standard),
      color var(--san-duration-instant) var(--san-ease-standard);
  }

  .action-button:hover:not(:disabled) {
    background: var(--san-state-layer-hover);
    color: var(--san-text);
  }

  .action-button:active:not(:disabled) {
    background: var(--san-state-layer-pressed);
  }

  .action-button:disabled {
    color: var(--san-text-disabled);
    cursor: not-allowed;
  }

  .action-button svg {
    /* Embedded action-button SVGs stay at --san-size-icon-sm (1rem) to fit cleanly in sm fields. */
    inline-size: var(--san-size-icon-sm);
    block-size: var(--san-size-icon-sm);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .action-button {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .native-control {
      color: CanvasText;
    }

    .native-control:disabled {
      color: GrayText;
    }

    .action-button {
      color: ButtonText;
    }

    .action-button:disabled {
      color: GrayText;
    }
  }
`;
