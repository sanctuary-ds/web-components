import { css } from "lit";

/**
 * Maps the combobox's tier-5 properties onto the field shell hooks (`fieldShellStyles`) and
 * the shared panel hooks (`panelStyles`), and styles the native input, chips and chevron.
 */
export const comboboxStyles = css`
  :host {
    --_field-bg: var(--san-combobox-bg, var(--san-surface));
    --_field-border: var(--san-combobox-border, var(--san-border-strong));
    --_field-border-hover: var(--san-combobox-border-hover, var(--san-text-muted));
    --_field-border-focus: var(--san-combobox-border-focus, var(--san-accent));
    --_field-fg: var(--san-combobox-fg, var(--san-text));
    --_field-label-color: var(--san-combobox-label-color, var(--san-text));
    --_field-height: var(--san-combobox-height, var(--_size-height));
    --_field-radius: var(--san-combobox-radius, var(--_size-radius));
    --_field-padding-inline: var(--san-combobox-padding-inline, var(--_size-padding-inline));
    --_field-gap: var(--san-combobox-gap, var(--_size-gap));
    --_field-font: var(--san-combobox-font, var(--_size-font));
    --_field-tracking: var(--_size-tracking);
    --_field-label-font: var(--san-combobox-label-font, var(--_size-label-font));
    --_field-label-tracking: var(--_size-label-tracking);
    --_field-icon-size: var(--san-combobox-icon-size, var(--_size-icon-size));

    --_panel-surface: var(--san-combobox-background, var(--san-surface-raised-2));
    --_panel-elevation: var(--san-combobox-shadow, var(--san-elevation-3));
    --_panel-border-color: var(--san-combobox-border-color, var(--san-border-subtle));
    --_panel-radius: var(--san-combobox-panel-radius, var(--san-radius-md));
    --_panel-padding: var(--san-combobox-panel-padding, var(--san-space-1));
    --_panel-offset: var(--san-combobox-offset, var(--san-space-1));
    --_panel-max-height: var(--san-combobox-max-height, 24rem);
  }

  :host([variant="filled"]) {
    --_field-bg: var(--san-combobox-bg, var(--san-surface-sunken));
    --_field-border: var(--san-combobox-border, var(--san-border-subtle));
    --_field-border-hover: var(--san-combobox-border-hover, var(--san-border-strong));
  }

  .control {
    cursor: text;
  }

  :host([multiple]) .control {
    padding-block: var(--san-space-1);
  }

  /* Chips and the input share one wrapping row, so chips wrap inside the control. */
  .entries {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: center;
    align-self: stretch;
    gap: var(--san-combobox-chip-gap, var(--san-space-1));
    min-inline-size: 0;
  }

  .native-control {
    flex: 1 1 4rem;
    min-inline-size: 4rem;
    inline-size: 0;
    align-self: stretch;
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
    color: var(--san-combobox-placeholder-color, var(--san-text-subtle));
    opacity: 1;
  }

  .native-control::selection {
    background: var(--san-selection-bg);
    color: var(--san-selection-fg);
  }

  .native-control:disabled {
    color: var(--san-text-disabled);
    cursor: not-allowed;
  }

  .native-control:disabled::placeholder {
    color: var(--san-text-disabled);
  }

  .chevron {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--san-text-muted);
    cursor: pointer;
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
    cursor: not-allowed;
  }

  :host(:disabled) .control,
  :host([disabled]) .control {
    cursor: not-allowed;
  }

  .empty {
    padding: var(--san-space-2) var(--san-space-3);
    color: var(--san-text-muted);
    font: var(--san-type-body-md);
  }

  .empty[hidden] {
    display: none;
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

    .empty {
      color: CanvasText;
    }
  }
`;
