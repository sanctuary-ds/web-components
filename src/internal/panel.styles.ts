import { type CSSResult, css, unsafeCSS } from "lit";

/**
 * Selectors that place the floating panel on one element: the host itself (`<san-menu>`)
 * or an inner `.panel` popover (`<san-select>`). The anchor position controller always
 * reflects its `anchored`/`fallback`, `side-*` and `align-*` custom states on the host.
 */
interface PanelSelectors {
  /** The popover element that paints the panel. */
  panel: string;
  /** The panel while the host matches the compound `states` (e.g. `:state(anchored)`). */
  state: (states: string) => string;
  /** The panel while its popover is open. */
  open: string;
}

/**
 * Floating panel shared by popover-based lists. Components set the private hooks on
 * `:host` from their own tier-5 properties; every hook falls back to the system default:
 *
 * - `--_panel-surface` (`--san-surface-raised-2`), `--_panel-elevation` (`--san-elevation-3`)
 * - `--_panel-border-color` (`--san-border-subtle`), `--_panel-radius` (`--san-radius-md`)
 * - `--_panel-padding` (`--san-space-1`), `--_panel-offset` (`--san-space-1`, gap to the anchor)
 * - `--_panel-min-width` (`10rem`), `--_panel-max-width` (`20rem`), `--_panel-max-height` (`24rem`)
 */
function panel(selectors: PanelSelectors): CSSResult {
  const self = unsafeCSS(selectors.panel);
  const open = unsafeCSS(selectors.open);
  /** Selector of the panel while the host matches `states`. */
  const whenHost = (states: string) => unsafeCSS(selectors.state(states));
  /** Whole rule for the panel while the host matches `states`. */
  const ruleWhenHost = (states: string, declarations: string) =>
    unsafeCSS(`${selectors.state(states)} { ${declarations} }`);
  const offset = "var(--_panel-offset, var(--san-space-1))";

  return css`
    ${self} {
      /* Overrides the UA [popover] defaults (centered, Canvas colors). */
      box-sizing: border-box;
      min-inline-size: var(--_panel-min-width, 10rem);
      max-inline-size: var(--_panel-max-width, 20rem);
      max-block-size: var(--_panel-max-height, 24rem);
      margin: 0;
      padding: var(--_panel-padding, var(--san-space-1));
      overflow: auto;
      overscroll-behavior: contain;
      border: var(--san-border-width-sm, 1px) solid
        var(--_panel-border-color, var(--san-border-subtle));
      border-radius: var(--_panel-radius, var(--san-radius-md));
      background: var(--_panel-surface, var(--san-surface-raised-2));
      box-shadow: var(--_panel-elevation, var(--san-elevation-3));
      color: var(--san-text);
      font: var(--san-type-body-md);

      /* Opacity-only fade (see <san-tooltip>): exit state; @starting-style gives the entry. */
      opacity: 0;
      transition-property: opacity, display, overlay;
      transition-duration: var(--san-duration-fast);
      transition-timing-function: var(--san-ease-exit);
      transition-behavior: allow-discrete;
    }

    ${open} {
      opacity: 1;
      transition-timing-function: var(--san-ease-enter);
    }

    @starting-style {
      ${open} {
        opacity: 0;
      }
    }

    /* Gap on the side facing the anchor (flipped along with position-try-fallbacks). */
    ${ruleWhenHost(":state(side-top)", `margin-bottom: ${offset};`)}
    ${ruleWhenHost(":state(side-bottom)", `margin-top: ${offset};`)}
    ${ruleWhenHost(":state(side-left)", `margin-right: ${offset};`)}
    ${ruleWhenHost(":state(side-right)", `margin-left: ${offset};`)}

    ${whenHost(":state(anchored)")} {
      inset: auto;
      position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
    }

    ${whenHost(":state(anchored):state(side-left)")},
    ${whenHost(":state(anchored):state(side-right)")} {
      position-try-fallbacks: flip-inline, flip-block, flip-block flip-inline;
    }

    ${ruleWhenHost(":state(anchored):state(side-top):state(align-center)", "position-area: top; justify-self: anchor-center;")}
    ${ruleWhenHost(":state(anchored):state(side-top):state(align-left)", "position-area: top span-right;")}
    ${ruleWhenHost(":state(anchored):state(side-top):state(align-right)", "position-area: top span-left;")}
    ${ruleWhenHost(":state(anchored):state(side-bottom):state(align-center)", "position-area: bottom; justify-self: anchor-center;")}
    ${ruleWhenHost(":state(anchored):state(side-bottom):state(align-left)", "position-area: bottom span-right;")}
    ${ruleWhenHost(":state(anchored):state(side-bottom):state(align-right)", "position-area: bottom span-left;")}
    ${ruleWhenHost(":state(anchored):state(side-left):state(align-center)", "position-area: left; align-self: anchor-center;")}
    ${ruleWhenHost(":state(anchored):state(side-left):state(align-top)", "position-area: left span-bottom;")}
    ${ruleWhenHost(":state(anchored):state(side-left):state(align-bottom)", "position-area: left span-top;")}
    ${ruleWhenHost(":state(anchored):state(side-right):state(align-center)", "position-area: right; align-self: anchor-center;")}
    ${ruleWhenHost(":state(anchored):state(side-right):state(align-top)", "position-area: right span-bottom;")}
    ${ruleWhenHost(":state(anchored):state(side-right):state(align-bottom)", "position-area: right span-top;")}

    ${whenHost(":state(fallback)")} {
      inset: auto;
      top: var(--_y, 0px);
      left: var(--_x, 0px);
    }

    @media (prefers-reduced-motion: reduce) {
      ${self} {
        transition: none;
      }
    }

    @media (forced-colors: active) {
      ${self} {
        border-color: CanvasText;
        background: Canvas;
        color: CanvasText;
        box-shadow: none;
      }
    }
  `;
}

/** Panel painted by an inner `.panel` popover of the component's shadow root. */
export const panelStyles: CSSResult = panel({
  panel: ".panel",
  state: (states) => `:host(${states}) .panel`,
  open: ".panel:popover-open",
});

/** Panel painted by the host itself (the host is the popover). */
export const hostPanelStyles: CSSResult = panel({
  panel: ":host",
  state: (states) => `:host(${states})`,
  open: ":host(:popover-open)",
});

/**
 * Item of a panel list, painted on the item host. Hooks (set on the item `:host`):
 * `--_panel-item-height` (`--san-size-control-md`), `--_panel-item-radius`
 * (`--san-radius-sm`), `--_panel-item-icon-size` (`--san-size-icon-sm`). Pair it with
 * `hostStateLayerStyles` for the hover/highlighted/pressed layer. Expects a `.label`
 * wrapper around the default slot and optional `start`/`end` slots.
 */
export const panelItemStyles: CSSResult = css`
  :host {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--san-space-2);
    box-sizing: border-box;
    min-block-size: var(--_panel-item-height, var(--san-size-control-md));
    padding-block: var(--san-space-1);
    padding-inline: var(--san-space-3);
    border-radius: var(--_panel-item-radius, var(--san-radius-sm));
    color: var(--san-text);
    font: var(--san-type-body-md);
    letter-spacing: var(--san-type-body-md-tracking);
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }

  :host(:focus) {
    outline: none;
  }

  :host(:focus-visible) {
    outline: var(--san-focus-ring, 0.125rem solid currentColor);
    outline-offset: calc(-1 * var(--san-focus-ring-width, 0.125rem));
  }

  :host([disabled]) {
    color: var(--san-text-disabled);
    cursor: default;
  }

  .label {
    flex: 1 1 auto;
    min-inline-size: 0;
  }

  ::slotted([slot="end"]) {
    color: var(--san-text-muted);
    font: var(--san-type-label-sm);
    letter-spacing: var(--san-type-label-sm-tracking);
  }

  :host([disabled]) ::slotted([slot="end"]) {
    color: inherit;
  }

  ::slotted(svg),
  ::slotted(img) {
    flex: none;
    inline-size: var(--_panel-item-icon-size, var(--san-size-icon-sm));
    block-size: var(--_panel-item-icon-size, var(--san-size-icon-sm));
  }

  @media (forced-colors: active) {
    :host([disabled]) {
      color: GrayText;
    }

    :host(:focus-visible) {
      outline-color: Highlight;
    }
  }
`;
