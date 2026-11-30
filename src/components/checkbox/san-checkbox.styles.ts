import { css } from "lit";

/**
 * `<san-checkbox>` styles layered over `fieldShellStyles`.
 *
 * The shell provides label, footer, hint, error, size scale, and validation
 * focus-ring remapping; this sheet adds the inline choice layout, the glazed
 * indicator box, and the minimum hit target.
 */
export const checkboxStyles = css`
  :host {
    --_box-size: var(--san-checkbox-size, var(--san-size-icon-md));
    --_box-radius: var(--san-checkbox-radius, var(--san-radius-xs));
    --_gap: var(--san-checkbox-gap, var(--_size-gap));

    --_bg: var(--san-checkbox-bg, var(--san-surface));
    --_bg-hover: var(--san-checkbox-bg, var(--san-surface));
    --_border: var(--san-checkbox-border, var(--san-border-strong));
    --_border-hover: var(--san-checkbox-border-hover, var(--san-text-muted));
    --_bg-image: none;
    --_shadow: none;
    --_mark: var(--san-checkbox-checked-fg, var(--san-glaze-fg));

    /* Choice labels read as body copy rather than field captions. */
    --_field-label-font: var(--san-checkbox-label-font, var(--_size-font));
    --_field-label-tracking: var(--_size-tracking);
    --_field-label-color: var(--san-checkbox-label-color, var(--san-text));

    display: inline-block;
    inline-size: auto;
    vertical-align: top;
    -webkit-tap-highlight-color: transparent;
  }

  :host([size="sm"]) {
    --_box-size: var(--san-checkbox-size, var(--san-size-icon-sm));
  }

  :host([size="lg"]) {
    --_box-size: var(--san-checkbox-size, var(--san-size-icon-lg));
    --_box-radius: var(--san-checkbox-radius, var(--san-radius-sm));
  }

  .row {
    display: inline-flex;
    align-items: flex-start;
    gap: var(--_gap);
    cursor: pointer;
    user-select: none;
  }

  .label {
    align-self: auto;
  }

  .box {
    position: relative;
    isolation: isolate;
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    inline-size: var(--_box-size);
    block-size: var(--_box-size);
    /* Center the box on the first line of the label text. */
    margin-block: max(0px, calc((1lh - var(--_box-size)) / 2));
  }

  /* Invisible hit area reaching the minimum touch target without affecting layout. */
  .box::before {
    content: "";
    position: absolute;
    inset-block-start: 50%;
    inset-inline-start: 50%;
    inline-size: var(--san-size-target-min);
    block-size: var(--san-size-target-min);
    translate: -50% -50%;
    z-index: 0;
  }

  .native-control {
    grid-area: 1 / 1;
    position: relative;
    z-index: 1;
    appearance: none;
    margin: 0;
    inline-size: 100%;
    block-size: 100%;
    border: var(--san-border-width-md) solid var(--_border);
    border-radius: var(--_box-radius);
    background-color: var(--_bg);
    background-image: var(--_bg-image);
    box-shadow: var(--_shadow);
    cursor: inherit;
    transition:
      background-color var(--san-duration-fast) var(--san-ease-standard),
      border-color var(--san-duration-fast) var(--san-ease-standard),
      box-shadow var(--san-duration-fast) var(--san-ease-standard);
  }

  .indicator {
    grid-area: 1 / 1;
    position: relative;
    z-index: 2;
    inline-size: 100%;
    block-size: 100%;
    color: var(--_mark);
    opacity: 0;
    scale: 0.6;
    pointer-events: none;
    transition:
      opacity var(--san-duration-fast) var(--san-ease-standard),
      scale var(--san-duration-fast) var(--san-ease-standard);
  }

  :host(:is(:state(checked), :state(indeterminate))) {
    --_bg: var(--san-checkbox-checked-bg, var(--san-glaze-bg));
    --_bg-hover: var(--san-checkbox-checked-bg-hover, var(--san-glaze-bg-hover));
    /* --san-glaze-border is transparent on filled glazing, so the box border follows the fill. */
    --_border: var(--san-checkbox-checked-border, var(--san-checkbox-checked-bg, var(--san-glaze-bg)));
    --_border-hover: var(
      --san-checkbox-checked-border,
      var(--san-checkbox-checked-bg-hover, var(--san-glaze-bg-hover))
    );
    --_bg-image: var(--san-glaze-sheen);
    --_shadow: var(--san-glaze-glow);
  }

  :host(:is(:state(checked), :state(indeterminate))) .indicator {
    opacity: 1;
    scale: 1;
  }

  :host(:not(:disabled):not([disabled])) .row:hover {
    --_bg: var(--_bg-hover);
    --_border: var(--_border-hover);
  }

  :host(:not(:disabled):not([disabled])) .native-control:active {
    translate: 0 1px;
  }

  :host(:is(:state(user-invalid), :state(error)):not(:disabled):not([disabled])) {
    --_border: var(--san-danger);
    --_border-hover: var(--san-danger);
  }

  :host(:disabled),
  :host([disabled]) {
    --_bg: var(--san-surface-sunken);
    --_border: var(--san-border-subtle);
    --_bg-image: none;
    --_shadow: none;
  }

  :host(:is(:disabled, [disabled]):is(:state(checked), :state(indeterminate))) {
    --_bg: var(--san-text-disabled);
    --_border: var(--san-text-disabled);
    --_mark: var(--san-surface);
  }

  :host(:disabled) .row,
  :host([disabled]) .row {
    cursor: not-allowed;
  }

  .footer {
    padding-inline-start: calc(var(--_box-size) + var(--_gap));
  }

  @media (prefers-reduced-motion: reduce) {
    .native-control,
    .indicator {
      transition: none;
    }

    :host(:not(:disabled):not([disabled])) .native-control:active {
      translate: none;
    }
  }

  @media (forced-colors: active) {
    .native-control,
    .indicator {
      forced-color-adjust: none;
    }

    .native-control {
      background: Canvas;
      border-color: ButtonText;
      box-shadow: none;
    }

    :host(:is(:state(checked), :state(indeterminate))) .native-control {
      background: Highlight;
      border-color: Highlight;
    }

    .indicator {
      color: HighlightText;
    }

    :host(:disabled) .native-control,
    :host([disabled]) .native-control {
      border-color: GrayText;
    }

    :host(:is(:disabled, [disabled]):is(:state(checked), :state(indeterminate))) .native-control {
      background: GrayText;
    }

    :host(:disabled) .indicator,
    :host([disabled]) .indicator {
      color: Canvas;
    }

    .native-control:focus-visible {
      outline: 0.125rem solid Highlight;
    }
  }
`;
