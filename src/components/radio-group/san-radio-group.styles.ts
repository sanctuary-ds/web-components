import { css } from "lit";

/**
 * `<san-radio-group>` styles layered over `fieldShellStyles`.
 *
 * The shell provides label, footer, hint, error, and size scale; this sheet
 * adds the option layout and the invalid border hand-off to child radios.
 */
export const radioGroupStyles = css`
  :host {
    --_field-label-font: var(--san-radio-group-label-font, var(--_size-label-font));
    --_field-label-color: var(--san-radio-group-label-color, var(--san-text));
  }

  .label {
    cursor: default;
  }

  .group {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--san-radio-group-gap, var(--san-space-1));
  }

  :host([orientation="horizontal"]) .group {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: flex-start;
    column-gap: var(--san-radio-group-gap, var(--san-space-4));
  }

  /* Inherited by slotted radios: overrides their circle border while feedback is visible. */
  :host(:is(:state(user-invalid), :state(error)):not(:disabled):not([disabled])) .group {
    --_san-radio-group-invalid: var(--san-danger);
  }

  :host(:disabled) .label,
  :host([disabled]) .label {
    color: var(--san-text-disabled);
  }

  @media (forced-colors: active) {
    :host(:disabled) .label,
    :host([disabled]) .label {
      color: GrayText;
    }
  }
`;
