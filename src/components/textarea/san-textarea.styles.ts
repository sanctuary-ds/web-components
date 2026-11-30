import { css } from "lit";

export const textareaStyles = css`
  :host {
    --_field-bg: var(--san-textarea-bg, var(--san-surface));
    --_field-border: var(--san-textarea-border, var(--san-border-strong));
    --_field-border-hover: var(--san-textarea-border-hover, var(--san-text-muted));
    --_field-border-focus: var(--san-textarea-border-focus, var(--san-accent));
    --_field-fg: var(--san-textarea-fg, var(--san-text));
    --_field-label-color: var(--san-textarea-label-color, var(--san-text));
    --_field-radius: var(--san-textarea-radius, var(--_size-radius));
    --_field-padding-inline: var(--san-textarea-padding-inline, var(--_size-padding-inline));
    --_field-padding-block: var(--san-textarea-padding-block, var(--san-space-2));
    --_field-gap: var(--san-textarea-gap, var(--_size-gap));
    --_field-font: var(--san-textarea-font, var(--_size-font));
    --_field-tracking: var(--_size-tracking);
    --_field-label-font: var(--san-textarea-label-font, var(--_size-label-font));
    --_field-label-tracking: var(--_size-label-tracking);
  }

  :host([variant="filled"]) {
    --_field-bg: var(--san-textarea-bg, var(--san-surface-sunken));
    --_field-border: var(--san-textarea-border, var(--san-border-subtle));
    --_field-border-hover: var(--san-textarea-border-hover, var(--san-border-strong));
  }

  .control {
    align-items: stretch;
    min-block-size: auto;
    padding: 0;
  }

  textarea.native-control {
    display: block;
    flex: 1 1 auto;
    min-inline-size: 0;
    inline-size: 100%;
    margin: 0;
    padding-inline: var(--_field-padding-inline);
    padding-block: var(--_field-padding-block);
    border: 0;
    border-radius: inherit;
    background: transparent;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    caret-color: var(--san-accent);
    resize: vertical;
  }

  :host([resize="none"]) textarea.native-control {
    resize: none;
  }

  :host([resize="both"]) textarea.native-control {
    resize: both;
  }

  :host([resize="auto"]) textarea.native-control {
    field-sizing: content;
    block-size: auto;
    inline-size: 100%;
    /* Include vertical padding for border-box sizing so rows match visible text lines. */
    min-block-size: var(
      --san-textarea-min-height,
      calc(var(--_textarea-rows, 3) * 1lh + 2 * var(--_field-padding-block))
    );
    max-block-size: var(--san-textarea-max-height, none);
    resize: none;
  }

  textarea.native-control:focus,
  textarea.native-control:focus-visible {
    outline: none;
  }

  textarea.native-control::placeholder {
    color: var(--san-textarea-placeholder-color, var(--san-text-subtle));
    opacity: 1;
  }

  textarea.native-control::selection {
    background: var(--san-selection-bg);
    color: var(--san-selection-fg);
  }

  textarea.native-control:disabled {
    color: var(--san-text-disabled);
    cursor: not-allowed;
    resize: none;
  }

  textarea.native-control:disabled::placeholder {
    color: var(--san-text-disabled);
  }

  :host(:state(user-invalid)) textarea.native-control,
  :host(:state(error)) textarea.native-control {
    caret-color: var(--san-danger);
  }

  @media (forced-colors: active) {
    textarea.native-control {
      color: CanvasText;
    }

    textarea.native-control:disabled {
      color: GrayText;
    }
  }
`;
