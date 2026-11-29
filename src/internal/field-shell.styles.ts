import { css } from "lit";

/**
 * Private shared styles for self-contained Sanctuary form fields
 * (`<san-text-field>`, `<san-textarea>`, and future `*-field` controls).
 *
 * Components map their Tier-5 `--san-<component>-*` custom properties onto
 * the `--_field-*` private aliases below so layout, focus, validation,
 * disabled, read-only, reduced-motion, and forced-colors behavior stay aligned.
 */
export const fieldShellStyles = css`
  :host {
    --_size-height: var(--san-size-control-md);
    --_size-radius: var(--san-radius-md);
    --_size-padding-inline: var(--san-space-3);
    --_size-gap: var(--san-space-2);
    --_size-font: var(--san-type-body-md);
    --_size-tracking: var(--san-type-body-md-tracking);
    --_size-label-font: var(--san-type-label-md);
    --_size-label-tracking: var(--san-type-label-md-tracking);
    --_size-icon-size: var(--san-size-icon-md);
    display: block;
    inline-size: 100%;
    font: var(--_field-font, var(--_size-font));
    letter-spacing: var(--_field-tracking, var(--_size-tracking));
    color: var(--_field-fg, var(--san-text));
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--san-space-1-5);
  }

  .label {
    display: inline-flex;
    align-items: baseline;
    gap: var(--san-space-1);
    align-self: flex-start;
    font: var(--_field-label-font, var(--_size-label-font));
    letter-spacing: var(--_field-label-tracking, var(--_size-label-tracking));
    color: var(--_field-label-color, var(--san-text));
    cursor: pointer;
    user-select: none;
  }

  .required-indicator {
    color: var(--san-danger-text);
  }

  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
  }

  .control {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--_field-gap, var(--_size-gap));
    inline-size: 100%;
    min-block-size: var(--_field-height, var(--_size-height));
    padding-inline: var(--_field-padding-inline, var(--_size-padding-inline));
    border-radius: var(--_field-radius, var(--_size-radius));
    border: var(--san-border-width-sm) solid
      var(--_field-border, var(--san-border-strong));
    background: var(--_field-bg, var(--san-surface));
    color: var(--_field-fg, var(--san-text));
    transition:
      background-color var(--san-duration-fast) var(--san-ease-standard),
      border-color var(--san-duration-fast) var(--san-ease-standard),
      box-shadow var(--san-duration-fast) var(--san-ease-standard);
  }

  :host([variant="filled"]) .control {
    background: var(--_field-bg, var(--san-surface-sunken));
    border-color: var(--_field-border, var(--san-border-subtle));
  }

  :host(:not(:disabled):not([disabled]):not([readonly])) .control:hover {
    border-color: var(--_field-border-hover, var(--san-text-muted));
  }

  :host([variant="filled"]:not(:disabled):not([disabled]):not([readonly])) .control:hover {
    border-color: var(--_field-border-hover, var(--san-border-strong));
  }

  :host(:not(:disabled):not([disabled])) .control:focus-within {
    border-color: var(--_field-border-focus, var(--san-accent));
    box-shadow:
      0 0 0 1px var(--_field-border-focus, var(--san-accent)),
      var(--san-cast-sm);
  }

  :host([variant="filled"]:not(:disabled):not([disabled])) .control:focus-within {
    background: var(--_field-bg-focus, var(--san-surface));
  }

  :host(:not(:disabled):not([disabled])) .control:has(.native-control:focus-visible) {
    outline: var(--san-focus-ring);
    outline-offset: var(--san-focus-ring-offset);
  }

  :host([readonly]:not(:disabled):not([disabled])) .control {
    background: var(--san-surface-sunken);
    border-color: var(--san-border-subtle);
  }

  :host(:state(user-invalid)),
  :host(:state(error)) {
    --san-focus-ring-color: var(--san-danger);
    --san-focus-ring: var(--san-focus-ring-width) solid var(--san-danger);
  }

  :host(:state(user-invalid):not(:disabled):not([disabled])) .control,
  :host(:state(error):not(:disabled):not([disabled])) .control {
    border-color: var(--san-danger);
  }

  :host(:state(user-invalid):not(:disabled):not([disabled])) .control:focus-within,
  :host(:state(error):not(:disabled):not([disabled])) .control:focus-within {
    border-color: var(--san-danger);
    box-shadow:
      0 0 0 1px var(--san-danger),
      var(--san-danger-cast-sm);
  }

  :host(:disabled),
  :host([disabled]) {
    cursor: not-allowed;
  }

  :host(:disabled) .label,
  :host([disabled]) .label {
    color: var(--san-text-disabled);
    cursor: not-allowed;
  }

  :host(:disabled) .control,
  :host([disabled]) .control {
    background: var(--san-surface-disabled);
    border-color: var(--san-border-disabled);
    color: var(--san-text-disabled);
    box-shadow: none;
    cursor: not-allowed;
  }

  .start,
  .end {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: var(--san-text-muted);
  }

  :host(:disabled) .start,
  :host([disabled]) .start,
  :host(:disabled) .end,
  :host([disabled]) .end {
    color: var(--san-text-disabled);
  }

  .start ::slotted(*),
  .end ::slotted(*) {
    inline-size: var(--_field-icon-size, var(--_size-icon-size));
    block-size: var(--_field-icon-size, var(--_size-icon-size));
    flex-shrink: 0;
  }

  .footer {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--san-space-2);
  }

  .messages {
    display: flex;
    flex-direction: column;
    gap: var(--san-space-1);
    min-inline-size: 0;
    flex: 1 1 auto;
  }

  .error {
    display: inline-flex;
    align-items: flex-start;
    gap: var(--san-space-1);
    font: var(--san-type-body-sm);
    letter-spacing: var(--san-type-body-sm-tracking);
    color: var(--san-danger-text);
  }

  .error-icon {
    inline-size: var(--san-size-icon-sm);
    block-size: var(--san-size-icon-sm);
    flex-shrink: 0;
    margin-block-start: var(--san-space-0-5);
  }

  .hint {
    font: var(--san-type-body-sm);
    letter-spacing: var(--san-type-body-sm-tracking);
    color: var(--san-text-muted);
  }

  .counter {
    font: var(--san-type-label-sm);
    letter-spacing: var(--san-type-label-sm-tracking);
    font-variant-numeric: tabular-nums;
    color: var(--san-text-muted);
    flex-shrink: 0;
    margin-inline-start: auto;
  }

  :host(:disabled) .hint,
  :host([disabled]) .hint,
  :host(:disabled) .counter,
  :host([disabled]) .counter {
    color: var(--san-text-disabled);
  }

  /* Size scale */
  :host([size="sm"]) {
    --_size-height: var(--san-size-control-sm);
    --_size-radius: var(--san-radius-sm);
    --_size-padding-inline: var(--san-space-2-5);
    --_size-gap: var(--san-space-1-5);
    --_size-font: var(--san-type-body-sm);
    --_size-tracking: var(--san-type-body-sm-tracking);
    --_size-label-font: var(--san-type-label-sm);
    --_size-label-tracking: var(--san-type-label-sm-tracking);
    --_size-icon-size: var(--san-size-icon-sm);
  }

  :host([size="md"]) {
    --_size-height: var(--san-size-control-md);
    --_size-radius: var(--san-radius-md);
    --_size-padding-inline: var(--san-space-3);
    --_size-gap: var(--san-space-2);
    --_size-font: var(--san-type-body-md);
    --_size-tracking: var(--san-type-body-md-tracking);
    --_size-label-font: var(--san-type-label-md);
    --_size-label-tracking: var(--san-type-label-md-tracking);
    --_size-icon-size: var(--san-size-icon-md);
  }

  :host([size="lg"]) {
    --_size-height: var(--san-size-control-lg);
    --_size-radius: var(--san-radius-md);
    --_size-padding-inline: var(--san-space-4);
    --_size-gap: var(--san-space-2-5);
    --_size-font: var(--san-type-body-lg);
    --_size-tracking: var(--san-type-body-lg-tracking);
    --_size-label-font: var(--san-type-label-md);
    --_size-label-tracking: var(--san-type-label-md-tracking);
    --_size-icon-size: var(--san-size-icon-lg);
  }

  @media (prefers-reduced-motion: reduce) {
    .control {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    .control {
      background: Canvas;
      color: CanvasText;
      border-color: ButtonBorder;
      box-shadow: none;
    }

    :host(:not(:disabled):not([disabled])) .control:focus-within {
      border-color: Highlight;
      box-shadow: none;
    }

    :host(:not(:disabled):not([disabled])) .control:has(.native-control:focus-visible) {
      outline: 0.125rem solid Highlight;
    }

    :host(:disabled) .control,
    :host([disabled]) .control,
    :host(:disabled) .label,
    :host([disabled]) .label {
      color: GrayText;
      border-color: GrayText;
    }
  }
`;
