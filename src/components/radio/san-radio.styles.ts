import { css } from "lit";

/**
 * `<san-radio>` styles: inline choice row, glazed circle, contained hit target,
 * and the host focus ring drawn on the circle.
 *
 * The parent `<san-radio-group>` sets `--_san-radio-group-invalid` on its
 * radiogroup container while validation feedback is visible; it inherits into
 * each radio and overrides the circle border (resting and hover) unless disabled.
 */
export const radioStyles = css`
  :host {
    --_box-size: var(--san-radio-size, var(--san-size-icon-md));
    --_gap: var(--san-radio-gap, var(--san-space-2));
    --_target: max(var(--_box-size), var(--san-radio-target-size, var(--san-size-control-xs)));
    --_font: var(--san-radio-label-font, var(--san-type-body-md));
    --_tracking: var(--san-type-body-md-tracking);

    --_bg: var(--san-radio-bg, var(--san-surface));
    /* Unchecked hover keeps the resting background and only changes the border;
       the checked state overrides --_bg-hover with the glaze hover fill. */
    --_bg-hover: var(--san-radio-bg, var(--san-surface));
    --_border: var(--san-radio-border, var(--san-border-strong));
    --_border-hover: var(--san-radio-border-hover, var(--san-text-muted));
    --_bg-image: none;
    --_shadow: none;
    --_mark: var(--san-radio-checked-fg, var(--san-glaze-fg));

    display: inline-block;
    vertical-align: top;
    outline: none;
    font: var(--_font);
    letter-spacing: var(--_tracking);
    color: var(--san-radio-label-color, var(--san-text));
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  :host([size="sm"]) {
    --_box-size: var(--san-radio-size, var(--san-size-icon-sm));
    --_gap: var(--san-radio-gap, var(--san-space-1-5));
    --_font: var(--san-radio-label-font, var(--san-type-body-sm));
    --_tracking: var(--san-type-body-sm-tracking);
  }

  :host([size="lg"]) {
    --_box-size: var(--san-radio-size, var(--san-size-icon-lg));
    --_gap: var(--san-radio-gap, var(--san-space-2-5));
    --_font: var(--san-radio-label-font, var(--san-type-body-lg));
    --_tracking: var(--san-type-body-lg-tracking);
  }

  .row {
    display: inline-flex;
    align-items: flex-start;
    gap: var(--_gap);
  }

  /* In-flow hit target contained in the host so stacked neighbors never overlap. */
  .box {
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    inline-size: var(--_target);
    block-size: var(--_target);
    /* Center the target on the first line of the label text. */
    margin-block: max(0px, calc((1lh - var(--_target)) / 2));
  }

  .circle {
    grid-area: 1 / 1;
    inline-size: var(--_box-size);
    block-size: var(--_box-size);
    /* Border precedence, defined once here: the group's invalid color wins over the
       resting and hover borders (--_border is swapped for --_border-hover on hover,
       and per checked state). Disabled radios reset the hand-off to initial so they
       never show it. */
    border: var(--san-border-width-md) solid var(--_san-radio-group-invalid, var(--_border));
    border-radius: var(--san-radius-full);
    background-color: var(--_bg);
    background-image: var(--_bg-image);
    box-shadow: var(--_shadow);
    transition:
      background-color var(--san-duration-fast) var(--san-ease-standard),
      border-color var(--san-duration-fast) var(--san-ease-standard),
      box-shadow var(--san-duration-fast) var(--san-ease-standard);
  }

  .indicator {
    grid-area: 1 / 1;
    inline-size: calc(var(--_box-size) * 0.4);
    block-size: calc(var(--_box-size) * 0.4);
    border-radius: var(--san-radius-full);
    background-color: var(--_mark);
    opacity: 0;
    scale: 0.4;
    pointer-events: none;
    transition:
      opacity var(--san-duration-fast) var(--san-ease-standard),
      scale var(--san-duration-fast) var(--san-ease-standard);
  }

  :host(:state(checked)) {
    --_bg: var(--san-radio-checked-bg, var(--san-glaze-bg));
    --_bg-hover: var(--san-radio-checked-bg-hover, var(--san-glaze-bg-hover));
    /* --san-glaze-border is transparent on filled glazing, so the border follows the fill. */
    --_border: var(--san-radio-checked-border, var(--san-radio-checked-bg, var(--san-glaze-bg)));
    --_border-hover: var(
      --san-radio-checked-border,
      var(--san-radio-checked-bg-hover, var(--san-glaze-bg-hover))
    );
    --_bg-image: var(--san-glaze-sheen);
    --_shadow: var(--san-glaze-glow);
  }

  :host(:state(checked)) .indicator {
    opacity: 1;
    scale: 1;
  }

  :host(:not(:state(disabled)):hover) {
    --_bg: var(--_bg-hover);
    --_border: var(--_border-hover);
  }

  :host(:not(:state(disabled)):active) .circle {
    translate: 0 1px;
  }

  :host(:focus-visible) .circle {
    outline: var(--san-focus-ring, 0.125rem solid currentColor);
    outline-offset: var(--san-focus-ring-offset, 0.125rem);
  }

  :host(:state(disabled)) {
    --_san-radio-group-invalid: initial;
    --_bg: var(--san-surface-sunken);
    --_border: var(--san-border-subtle);
    --_bg-image: none;
    --_shadow: none;
    color: var(--san-text-disabled);
    cursor: not-allowed;
  }

  :host(:state(disabled):state(checked)) {
    --_bg: var(--san-text-disabled);
    --_border: var(--san-text-disabled);
    --_mark: var(--san-surface);
  }

  @media (prefers-reduced-motion: reduce) {
    .circle,
    .indicator {
      transition: none;
    }

    :host(:not(:state(disabled)):active) .circle {
      translate: none;
    }
  }

  @media (forced-colors: active) {
    .circle,
    .indicator {
      forced-color-adjust: none;
    }

    .circle {
      background: Canvas;
      border-color: ButtonText;
      box-shadow: none;
    }

    :host(:state(checked)) .circle {
      background: Highlight;
      border-color: Highlight;
    }

    .indicator {
      background: HighlightText;
    }

    :host(:state(disabled)) {
      color: GrayText;
    }

    :host(:state(disabled)) .circle {
      border-color: GrayText;
    }

    :host(:state(disabled):state(checked)) .circle {
      background: GrayText;
    }

    :host(:state(disabled)) .indicator {
      background: Canvas;
    }

    :host(:focus-visible) .circle {
      outline: 0.125rem solid Highlight;
    }
  }
`;
