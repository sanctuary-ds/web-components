import { css } from "lit";

/**
 * `<san-switch>` styles layered over `fieldShellStyles`.
 *
 * The shell provides label, footer, hint, error, size scale, and validation
 * focus-ring remapping; this sheet adds the inline/reversed switch layout,
 * the glazed pill track with sliding thumb, and the contained hit target.
 */
export const switchStyles = css`
  :host {
    --_track-width: var(--san-switch-width, var(--san-space-10));
    --_track-height: var(--san-switch-height, var(--san-space-6));
    --_thumb-inset: var(--san-space-0-5);
    --_thumb-size: var(
      --san-switch-thumb-size,
      calc(var(--_track-height) - 2 * var(--san-border-width-md) - 2 * var(--_thumb-inset))
    );
    --_thumb-travel: calc(
      var(--_track-width) - 2 * var(--san-border-width-md) - 2 * var(--_thumb-inset) -
        var(--_thumb-size)
    );
    --_track-radius: var(--san-switch-radius, var(--san-radius-full));
    --_gap: var(--san-switch-gap, var(--_size-gap));
    --_target: var(--san-switch-target-size, var(--san-size-control-xs));
    --_target-width: max(var(--_track-width), var(--_target));
    --_target-height: max(var(--_track-height), var(--_target));

    --_bg: var(--san-switch-bg, var(--san-surface-sunken));
    --_bg-hover: var(--san-switch-bg, var(--san-surface-sunken));
    --_border: var(--san-switch-border, var(--san-border-strong));
    --_border-hover: var(--san-switch-border-hover, var(--san-text-muted));
    --_thumb-bg: var(--san-switch-thumb-bg, var(--san-text-muted));
    --_thumb-bg-hover: var(--san-switch-thumb-bg, var(--san-text));
    --_bg-image: none;
    --_shadow: none;

    /* Switch labels read as body copy rather than field captions. */
    --_field-label-font: var(--san-switch-label-font, var(--_size-font));
    --_field-label-tracking: var(--_size-tracking);
    --_field-label-color: var(--san-switch-label-color, var(--san-text));

    display: inline-block;
    inline-size: auto;
    vertical-align: top;
    -webkit-tap-highlight-color: transparent;
  }

  :host([size="sm"]) {
    --_track-width: var(--san-switch-width, var(--san-space-8));
    --_track-height: var(--san-switch-height, var(--san-space-5));
  }

  :host([size="lg"]) {
    --_track-width: var(--san-switch-width, var(--san-space-12));
    --_track-height: var(--san-switch-height, calc(var(--san-space-6) + var(--san-space-1)));
  }

  .row {
    display: flex;
    align-items: flex-start;
    gap: var(--_gap);
    cursor: pointer;
    user-select: none;
  }

  :host([label-position="start"]) .row {
    flex-direction: row-reverse;
    justify-content: space-between;
  }

  .label {
    align-self: auto;
  }

  /* In-flow hit target contained in the host so stacked neighbors never overlap. */
  .hit-target {
    display: inline-grid;
    place-items: center;
    flex-shrink: 0;
    inline-size: var(--_target-width);
    block-size: var(--_target-height);
    /* Center the target on the first line of the label text. */
    margin-block: max(0px, calc((1lh - var(--_target-height)) / 2));
  }

  .track {
    display: inline-grid;
    align-items: center;
    justify-items: start;
    inline-size: var(--_track-width);
    block-size: var(--_track-height);
  }

  .native-control {
    grid-area: 1 / 1;
    appearance: none;
    margin: 0;
    inline-size: 100%;
    block-size: 100%;
    border: var(--san-border-width-md) solid var(--_border);
    border-radius: var(--_track-radius);
    background-color: var(--_bg);
    background-image: var(--_bg-image);
    background-origin: border-box;
    background-repeat: no-repeat;
    box-shadow: var(--_shadow);
    cursor: inherit;
    transition:
      background-color var(--san-duration-fast) var(--san-ease-standard),
      border-color var(--san-duration-fast) var(--san-ease-standard),
      box-shadow var(--san-duration-fast) var(--san-ease-standard);
  }

  .thumb {
    grid-area: 1 / 1;
    inline-size: var(--_thumb-size);
    block-size: var(--_thumb-size);
    margin-inline-start: calc(var(--san-border-width-md) + var(--_thumb-inset));
    border-radius: var(--san-radius-full);
    background-color: var(--_thumb-bg);
    pointer-events: none;
    transition:
      transform var(--san-duration-fast) var(--san-ease-standard),
      background-color var(--san-duration-fast) var(--san-ease-standard);
  }

  :host(:state(checked)) {
    --_bg: var(--san-switch-checked-bg, var(--san-glaze-bg));
    --_bg-hover: var(--san-switch-checked-bg-hover, var(--san-glaze-bg-hover));
    /* In pot-metal, --san-glaze-border is transparent so background fills to the outer edge;
       in flashed and grisaille, it provides the glazing's tinted or accent border. */
    --_border: var(--san-switch-checked-border, var(--san-glaze-border));
    --_border-hover: var(--san-switch-checked-border, var(--san-glaze-border));
    --_thumb-bg: var(--san-switch-checked-thumb-bg, var(--san-glaze-fg));
    --_thumb-bg-hover: var(--san-switch-checked-thumb-bg, var(--san-glaze-fg));
    --_bg-image: var(--san-glaze-sheen);
    --_shadow: var(--san-glaze-glow);
  }

  :host(:state(checked)) .thumb {
    transform: translateX(var(--_thumb-travel));
  }

  :host(:state(checked)) .track:dir(rtl) .thumb {
    transform: translateX(calc(-1 * var(--_thumb-travel)));
  }

  :host(:not(:disabled):not([disabled])) .row:hover {
    --_bg: var(--_bg-hover);
    --_border: var(--_border-hover);
    --_thumb-bg: var(--_thumb-bg-hover);
  }

  :host(:not(:disabled):not([disabled])) .track:has(.native-control:active) {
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
    --_thumb-bg: var(--san-text-disabled);
    --_bg-image: none;
    --_shadow: none;
  }

  :host(:is(:disabled, [disabled]):state(checked)) {
    --_bg: var(--san-text-disabled);
    --_border: var(--san-text-disabled);
    --_thumb-bg: var(--san-surface);
  }

  :host(:disabled) .row,
  :host([disabled]) .row {
    cursor: not-allowed;
  }

  .footer {
    padding-inline-start: calc(var(--_target-width) + var(--_gap));
  }

  :host([label-position="start"]) .footer {
    padding-inline-start: 0;
  }

  @media (prefers-reduced-motion: reduce) {
    .native-control,
    .thumb {
      transition: none;
    }

    :host(:not(:disabled):not([disabled])) .track:has(.native-control:active) {
      translate: none;
    }
  }

  @media (forced-colors: active) {
    .native-control,
    .thumb {
      forced-color-adjust: none;
    }

    .native-control {
      background: Canvas;
      border-color: ButtonText;
      box-shadow: none;
    }

    .thumb {
      background: ButtonText;
    }

    :host(:state(checked)) .native-control {
      background: Highlight;
      border-color: Highlight;
    }

    :host(:state(checked)) .thumb {
      background: HighlightText;
    }

    :host(:disabled) .native-control,
    :host([disabled]) .native-control {
      border-color: GrayText;
    }

    :host(:disabled) .thumb,
    :host([disabled]) .thumb {
      background: GrayText;
    }

    :host(:is(:disabled, [disabled]):state(checked)) .native-control {
      background: GrayText;
      border-color: GrayText;
    }

    :host(:is(:disabled, [disabled]):state(checked)) .thumb {
      background: Canvas;
    }

    .native-control:focus-visible {
      outline: 0.125rem solid Highlight;
    }
  }
`;
