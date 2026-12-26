import { css } from "lit";

/**
 * Maps the select's tier-5 properties onto the field shell hooks (`fieldShellStyles`) and
 * the shared panel hooks (`panelStyles`), and styles the trigger button and chevron.
 */
export const selectStyles = css`
  :host {
    --_field-bg: var(--san-select-bg, var(--san-surface));
    --_field-border: var(--san-select-border, var(--san-border-strong));
    --_field-border-hover: var(--san-select-border-hover, var(--san-text-muted));
    --_field-border-focus: var(--san-select-border-focus, var(--san-accent));
    --_field-fg: var(--san-select-fg, var(--san-text));
    --_field-label-color: var(--san-select-label-color, var(--san-text));
    --_field-height: var(--san-select-height, var(--_size-height));
    --_field-radius: var(--san-select-radius, var(--_size-radius));
    --_field-padding-inline: var(--san-select-padding-inline, var(--_size-padding-inline));
    --_field-gap: var(--san-select-gap, var(--_size-gap));
    --_field-font: var(--san-select-font, var(--_size-font));
    --_field-tracking: var(--_size-tracking);
    --_field-label-font: var(--san-select-label-font, var(--_size-label-font));
    --_field-label-tracking: var(--_size-label-tracking);
    --_field-icon-size: var(--san-select-icon-size, var(--_size-icon-size));

    --_panel-surface: var(--san-select-background, var(--san-surface-raised-2));
    --_panel-elevation: var(--san-select-shadow, var(--san-elevation-3));
    --_panel-border-color: var(--san-select-border-color, var(--san-border-subtle));
    --_panel-radius: var(--san-select-panel-radius, var(--san-radius-md));
    --_panel-padding: var(--san-select-panel-padding, var(--san-space-1));
    --_panel-offset: var(--san-select-offset, var(--san-space-1));
    --_panel-max-height: var(--san-select-max-height, 24rem);
  }

  :host([variant="filled"]) {
    --_field-bg: var(--san-select-bg, var(--san-surface-sunken));
    --_field-border: var(--san-select-border, var(--san-border-subtle));
    --_field-border-hover: var(--san-select-border-hover, var(--san-border-strong));
  }

  /* Keeps the focused look while the listbox is open (both active-descendant and real-focus fallback). */
  :host(:state(open):not(:disabled):not([disabled])) .control {
    border-color: var(--_field-border-focus, var(--san-accent));
    box-shadow:
      0 0 0 1px var(--_field-border-focus, var(--san-accent)),
      var(--san-cast-sm);
  }

  :host([variant="filled"]:state(open):not(:disabled):not([disabled])) .control {
    background: var(--_field-bg-focus, var(--san-surface));
  }

  :host(:state(open):state(user-invalid):not(:disabled):not([disabled])) .control,
  :host(:state(open):state(error):not(:disabled):not([disabled])) .control {
    border-color: var(--san-danger);
    box-shadow:
      0 0 0 1px var(--san-danger),
      var(--san-danger-cast-sm);
  }

  .control {
    cursor: pointer;
  }

  .native-control {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    align-self: stretch;
    min-inline-size: 0;
    inline-size: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-align: start;
    cursor: pointer;
  }

  .native-control:focus,
  .native-control:focus-visible {
    outline: none;
  }

  .native-control:disabled {
    color: var(--san-text-disabled);
    cursor: not-allowed;
  }

  .value {
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .value.placeholder {
    color: var(--san-select-placeholder-color, var(--san-text-subtle));
  }

  .native-control:disabled .value.placeholder {
    color: var(--san-text-disabled);
  }

  .chevron {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    color: var(--san-text-muted);
    pointer-events: none;
    transition: transform var(--san-duration-fast) var(--san-ease-standard);
  }

  .chevron svg {
    inline-size: var(--_field-icon-size, var(--_size-icon-size));
    block-size: var(--_field-icon-size, var(--_size-icon-size));
  }

  :host(:state(open)) .chevron {
    transform: rotate(180deg);
  }

  :host(:disabled) .chevron,
  :host([disabled]) .chevron {
    color: var(--san-text-disabled);
  }

  :host(:disabled) .control,
  :host([disabled]) .control {
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    .chevron {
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

    .chevron {
      color: ButtonText;
    }

    :host(:disabled) .chevron,
    :host([disabled]) .chevron {
      color: GrayText;
    }

    :host(:state(open):not(:disabled):not([disabled])) .control {
      border-color: Highlight;
      box-shadow: none;
    }
  }
`;
