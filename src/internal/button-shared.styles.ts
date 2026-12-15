import { css } from "lit";

/**
 * Shared base styles for button controls (`<san-button>`, `<san-icon-button>`)
 * bound exclusively to `@sanctuary-ds/tokens@0.5.0`.
 */
export const buttonSharedStyles = css`
  :host {
    display: inline-flex;
    vertical-align: middle;
    -webkit-tap-highlight-color: transparent;

    /* Default intent: accent */
    --_intent-color: var(--san-accent);
    --_intent-text: var(--san-accent-text);
    --_intent-container: var(--san-accent-container);
    --_intent-on-container: var(--san-accent-on-container);
    --_intent-cast-md: var(--san-cast-md);

    --_glaze-bg: var(--san-glaze-bg);
    --_glaze-bg-hover: var(--san-glaze-bg-hover);
    --_glaze-fg: var(--san-glaze-fg);
    --_glaze-border: var(--san-glaze-border);
    --_glaze-sheen: var(--san-glaze-sheen);
    --_glaze-glow: var(--san-glaze-glow);
    --_glaze-blur: var(--san-glaze-blur);

    --_non-filled-fg: var(--san-text);

    /* Default size: md */
    --_radius: var(--san-radius-md);
    --_icon-size: var(--san-size-icon-md);

    /* Default variant: filled */
    --_bg: var(--_glaze-bg);
    --_bg-hover: var(--_glaze-bg-hover);
    --_fg: var(--_glaze-fg);
    --_border: var(--_glaze-border);
    --_border-hover: var(--_glaze-border);
    --_bg-image: var(--_glaze-sheen);
    --_backdrop-filter: var(--_glaze-blur);
    --_shadow: var(--_glaze-glow), var(--san-elevation-1);
    --_shadow-hover: var(--_intent-cast-md), var(--san-elevation-2);

    color: var(--_btn-fg, var(--_fg));
  }

  /* Intent mappings */
  :host([intent="danger"]) {
    --_intent-color: var(--san-danger);
    --_intent-text: var(--san-danger-text);
    --_intent-container: var(--san-danger-container);
    --_intent-on-container: var(--san-danger-on-container);
    --_intent-cast-md: var(--san-danger-cast-md);

    --_glaze-bg: var(--san-danger-glaze-bg);
    --_glaze-bg-hover: var(--san-danger-glaze-bg-hover);
    --_glaze-fg: var(--san-danger-glaze-fg);
    --_glaze-border: var(--san-danger-glaze-border);
    --_glaze-sheen: var(--san-danger-glaze-sheen);
    --_glaze-glow: var(--san-danger-glaze-glow);
    --_glaze-blur: var(--san-danger-glaze-blur);

    --_non-filled-fg: var(--san-danger-text);
    --san-focus-ring-color: var(--san-danger);
    --san-focus-ring: var(--san-focus-ring-width) solid var(--san-focus-ring-color);
  }

  :host([intent="warning"]) {
    --_intent-color: var(--san-warning);
    --_intent-text: var(--san-warning-text);
    --_intent-container: var(--san-warning-container);
    --_intent-on-container: var(--san-warning-on-container);
    --_intent-cast-md: var(--san-warning-cast-md);

    --_glaze-bg: var(--san-warning-glaze-bg);
    --_glaze-bg-hover: var(--san-warning-glaze-bg-hover);
    --_glaze-fg: var(--san-warning-glaze-fg);
    --_glaze-border: var(--san-warning-glaze-border);
    --_glaze-sheen: var(--san-warning-glaze-sheen);
    --_glaze-glow: var(--san-warning-glaze-glow);
    --_glaze-blur: var(--san-warning-glaze-blur);

    --_non-filled-fg: var(--san-warning-text);
    --san-focus-ring-color: var(--san-warning);
    --san-focus-ring: var(--san-focus-ring-width) solid var(--san-focus-ring-color);
  }

  :host([intent="success"]) {
    --_intent-color: var(--san-success);
    --_intent-text: var(--san-success-text);
    --_intent-container: var(--san-success-container);
    --_intent-on-container: var(--san-success-on-container);
    --_intent-cast-md: var(--san-success-cast-md);

    --_glaze-bg: var(--san-success-glaze-bg);
    --_glaze-bg-hover: var(--san-success-glaze-bg-hover);
    --_glaze-fg: var(--san-success-glaze-fg);
    --_glaze-border: var(--san-success-glaze-border);
    --_glaze-sheen: var(--san-success-glaze-sheen);
    --_glaze-glow: var(--san-success-glaze-glow);
    --_glaze-blur: var(--san-success-glaze-blur);

    --_non-filled-fg: var(--san-success-text);
    --san-focus-ring-color: var(--san-success);
    --san-focus-ring: var(--san-focus-ring-width) solid var(--san-focus-ring-color);
  }

  :host([intent="info"]) {
    --_intent-color: var(--san-info);
    --_intent-text: var(--san-info-text);
    --_intent-container: var(--san-info-container);
    --_intent-on-container: var(--san-info-on-container);
    --_intent-cast-md: var(--san-info-cast-md);

    --_glaze-bg: var(--san-info-glaze-bg);
    --_glaze-bg-hover: var(--san-info-glaze-bg-hover);
    --_glaze-fg: var(--san-info-glaze-fg);
    --_glaze-border: var(--san-info-glaze-border);
    --_glaze-sheen: var(--san-info-glaze-sheen);
    --_glaze-glow: var(--san-info-glaze-glow);
    --_glaze-blur: var(--san-info-glaze-blur);

    --_non-filled-fg: var(--san-info-text);
    --san-focus-ring-color: var(--san-info);
    --san-focus-ring: var(--san-focus-ring-width) solid var(--san-focus-ring-color);
  }

  /* Variant mappings */
  :host([variant="soft"]) {
    --_bg: var(--_intent-container);
    --_bg-hover: var(--_intent-container);
    --_fg: var(--_intent-on-container);
    --_border: color-mix(in oklab, var(--_intent-color) 22%, transparent);
    --_border-hover: color-mix(in oklab, var(--_intent-color) 38%, transparent);
    --_bg-image: none;
    --_backdrop-filter: none;
    --_shadow: none;
    --_shadow-hover: none;
  }

  :host([variant="outlined"]) {
    --_bg: transparent;
    --_bg-hover: transparent;
    --_fg: var(--_non-filled-fg);
    --_border: var(--san-border-strong);
    --_border-hover: var(--_intent-color);
    --_bg-image: none;
    --_backdrop-filter: none;
    --_shadow: none;
    --_shadow-hover: none;
  }

  :host([variant="ghost"]) {
    --_bg: transparent;
    --_bg-hover: transparent;
    --_fg: var(--_intent-text);
    --_border: transparent;
    --_border-hover: transparent;
    --_bg-image: none;
    --_backdrop-filter: none;
    --_shadow: none;
    --_shadow-hover: none;
  }

  /* Size mappings */
  :host([size="sm"]) {
    --_radius: var(--san-radius-sm);
    --_icon-size: var(--san-size-icon-sm);
  }

  :host([size="lg"]) {
    --_radius: var(--san-radius-md);
    --_icon-size: var(--san-size-icon-lg);
  }

  :host([pill]) {
    --_radius: var(--san-radius-full);
  }

  /* Disabled mappings (host attribute or ancestor disabled fieldset) */
  :host([disabled]),
  :host(:disabled) {
    --_bg: var(--san-surface-disabled);
    --_bg-hover: var(--san-surface-disabled);
    --_fg: var(--san-text-disabled);
    --_border: var(--san-border-disabled);
    --_border-hover: var(--san-border-disabled);
    --_bg-image: none;
    --_backdrop-filter: none;
    --_shadow: none;
    --_shadow-hover: none;
  }

  :host([variant="outlined"]:is([disabled], :disabled)) {
    --_bg: transparent;
    --_bg-hover: transparent;
  }

  :host([variant="ghost"]:is([disabled], :disabled)) {
    --_bg: transparent;
    --_bg-hover: transparent;
    --_border: transparent;
    --_border-hover: transparent;
  }

  .control {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-inline-size: 0;
    margin: 0;
    border: var(--san-border-width-sm) solid var(--_btn-border, var(--_border));
    border-radius: var(--_btn-radius, var(--_radius));
    background-color: var(--_btn-bg, var(--_bg));
    background-image: var(--_bg-image);
    backdrop-filter: var(--_backdrop-filter);
    box-shadow: var(--_shadow);
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-decoration: none;
    appearance: none;
    cursor: pointer;
    user-select: none;
    transition:
      background-color var(--san-duration-fast) var(--san-ease-standard),
      border-color var(--san-duration-fast) var(--san-ease-standard),
      color var(--san-duration-fast) var(--san-ease-standard),
      box-shadow var(--san-duration-fast) var(--san-ease-standard),
      translate var(--san-duration-fast) var(--san-ease-standard);
  }

  .control::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background-color: transparent;
    pointer-events: none;
    transition: background-color var(--san-duration-fast) var(--san-ease-standard);
  }

  :host(:not([disabled]):not(:disabled):not(:state(loading))) .control:hover {
    background-color: var(--_btn-bg-hover, var(--_bg-hover));
    border-color: var(--_btn-border-hover, var(--_border-hover));
    box-shadow: var(--_shadow-hover);
  }

  /* :not(:active) lets the pressed layer below show while the pointer is still over the control. */
  :host(:not([disabled]):not(:disabled):not(:state(loading)):is([variant="soft"], [variant="outlined"], [variant="ghost"]))
    .control:hover:not(:active)::before {
    background-color: var(--san-state-layer-hover);
  }

  :host(:not([disabled]):not(:disabled):not(:state(loading))) .control:active {
    translate: 0 1px;
    box-shadow: var(--_shadow);
    transition-duration: var(--san-duration-instant);
  }

  :host(:not([disabled]):not(:disabled):not(:state(loading))) .control:active::before {
    background-color: var(--san-state-layer-pressed);
  }

  :host(:is([disabled], :disabled)) .control {
    cursor: not-allowed;
  }

  :host(:state(loading)) .control {
    cursor: progress;
  }

  .spinner {
    position: absolute;
    inset-block-start: 50%;
    inset-inline-start: 50%;
    inline-size: var(--_icon-size);
    block-size: var(--_icon-size);
    transform: translate(-50%, -50%);
    border: var(--san-border-width-md) solid currentColor;
    border-block-start-color: transparent;
    border-radius: var(--san-radius-full);
    animation: san-button-spin var(--san-duration-procession) var(--san-ease-linear) infinite;
    pointer-events: none;
  }

  @keyframes san-button-spin {
    to {
      transform: translate(-50%, -50%) rotate(360deg);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .control,
    .control::before {
      transition: none;
    }

    .control:active {
      translate: none !important;
    }

    .spinner {
      animation: none;
    }
  }
`;
