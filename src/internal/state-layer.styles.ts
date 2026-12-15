import { type CSSResult, css, unsafeCSS } from "lit";

/**
 * Selectors that place the state layer on one element. Every state selector ends on the
 * element that owns the `::before` layer, and all of them share the same specificity, so
 * source order decides: hover (gated by `@media (hover: hover)`), then highlighted, then
 * pressed, then disabled.
 */
interface StateLayerSelectors {
  /** The element that paints the layer (its `::before`). */
  layer: string;
  hover: string;
  highlighted: string;
  pressed: string;
  /** A disabled host and, for inner layers, a disabled native control. */
  disabled: readonly string[];
}

function stateLayer(s: StateLayerSelectors): CSSResult {
  const before = (...selectors: readonly string[]) =>
    selectors.map((selector) => `${selector}::before`).join(", ");
  const rules = `
    :host {
      --_state-layer-color: initial;
      --_state-layer-hover: initial;
      --_state-layer-pressed: initial;
    }

    ${before(s.layer)} {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      color: var(--_state-layer-color, currentColor);
      background-color: transparent;
      pointer-events: none;
      transition: background-color var(--san-duration-fast) var(--san-ease-standard);
    }

    @media (hover: hover) {
      ${before(s.hover)} {
        background-color: var(--_state-layer-hover, var(--san-state-layer-hover));
      }
    }

    ${before(s.highlighted)} {
      background-color: var(--_state-layer-hover, var(--san-state-layer-hover));
    }

    ${before(s.pressed)} {
      background-color: var(--_state-layer-pressed, var(--san-state-layer-pressed));
    }

    ${before(...s.disabled)} {
      background-color: transparent;
    }

    @media (prefers-reduced-motion: reduce) {
      ${before(s.layer)} {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      ${before(s.layer)} {
        display: none;
      }

      ${s.highlighted} {
        forced-color-adjust: none;
        background-color: Highlight;
        color: HighlightText;
      }
    }
  `;
  return unsafeCSS(rules);
}

/**
 * Shared interaction state layer on an inner `.state-layer` element (internal).
 *
 * One `::before` overlay paints `--san-state-layer-hover` on pointer hover and while the
 * host matches `:state(highlighted)` (keyboard or roving highlight, same look as hover),
 * and `--san-state-layer-pressed` while pressed. Hover applies only under
 * `@media (hover: hover)`, so touch screens never keep a sticky hover layer; pressed and
 * highlighted stay unconditional. The `.state-layer` element (or an
 * ancestor) must establish the containing block (`position: relative`).
 *
 * Internal hooks, read on the layer and reset on `:host` so they never leak into nested
 * components:
 * - `--_state-layer-color` retints the layer. The tokens mix `currentColor`, which
 *   resolves where they are used, so the layer sets `color` instead of re-mixing tokens.
 * - `--_state-layer-hover` / `--_state-layer-pressed` replace one state's paint; set
 *   `transparent` to drop it (e.g. filled variants without a hover layer).
 *
 * Disabled hosts (`[disabled]`, `:disabled`) and disabled native `.state-layer` controls
 * paint nothing. In forced colors the layer is hidden and `:state(highlighted)` paints
 * `Highlight` / `HighlightText`, as native menus do.
 */
export const stateLayerStyles: CSSResult = css`${stateLayer({
  layer: ".state-layer",
  hover: ":host .state-layer:hover",
  highlighted: ":host(:state(highlighted)) .state-layer",
  pressed: ":host .state-layer:active",
  disabled: [":host(:is([disabled], :disabled)) .state-layer", ":host .state-layer:disabled"],
})}`;

/** {@link stateLayerStyles} with the layer on `:host` itself (e.g. `<san-tab>`). */
export const hostStateLayerStyles: CSSResult = css`${stateLayer({
  layer: ":host",
  hover: ":host(:hover)",
  highlighted: ":host(:state(highlighted))",
  pressed: ":host(:active)",
  disabled: [":host(:is([disabled], :disabled))"],
})}`;
