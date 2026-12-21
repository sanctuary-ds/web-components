import type { ReactiveController, ReactiveControllerHost } from "lit";
import { overlaySupport } from "./support.js";

/** Preferred side of an overlay relative to its anchor; `start`/`end` follow the anchor's direction. */
export type OverlayPlacement = "top" | "bottom" | "start" | "end";

/**
 * Alignment of an overlay along its side: `center` on the anchor, or its `start`/`end` edge
 * flush with the anchor's. Inline (`top`/`bottom`) sides align on the inline axis following
 * the anchor's direction; block (`start`/`end`) sides align on the block axis (`start` = top).
 */
export type OverlayAlign = "start" | "center" | "end";

/** Physical side an overlay is placed on. */
export type OverlaySide = "top" | "bottom" | "left" | "right";

/** Physical edge shared with the anchor, or `center`. */
export type OverlayEdge = OverlaySide | "center";

const SIDES: readonly OverlaySide[] = ["top", "bottom", "left", "right"];

const EDGES: readonly OverlayEdge[] = [...SIDES, "center"];

const OPPOSITE: Record<OverlaySide, OverlaySide> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

export interface AnchorPositionOptions {
  /** Prefix of the generated `anchor-name`, e.g. `san-tooltip` -> `--san-tooltip-1`. */
  prefix: string;
  /** Toggles the host's `:state(...)` custom states. */
  setState: (name: string, active: boolean) => void;
  /**
   * The popover element to position, when it is not the host itself (e.g. an inner
   * `.panel` of the host's shadow root). Resolved on each {@link attach}, which does
   * nothing while it returns `null` (before the first render). States are still
   * reported on the host through `setState`.
   */
  element?: () => HTMLElement | null;
}

let counter = 0;

/**
 * Positions a popover next to an anchor element (shared overlay base for tooltip, menu
 * and select). The popover is the host itself or, with the `element` option, an inner
 * element of its shadow root. The host reflects the mode, side and alignment as custom
 * states (`anchored` or `fallback`, `side-top|bottom|left|right`, and
 * `align-center|top|bottom|left|right`) so its styles can apply `position-area` and the
 * gap margin on the side facing the anchor.
 *
 * - CSS Anchor Positioning when supported and the anchor shares the popover's tree scope:
 *   appends a generated `anchor-name` to the anchor and sets `position-anchor` on the
 *   popover; the stylesheet flips through `position-try-fallbacks`.
 * - Otherwise a JS fallback: fixed `--_x`/`--_y` coordinates of the margin box, flipped
 *   to the opposite side when the preferred one does not fit, and recomputed on scroll and
 *   resize while attached.
 */
export class AnchorPositionController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #options: AnchorPositionOptions;
  readonly #name: string;
  #anchor: HTMLElement | null = null;
  /** The positioned popover while attached (the host or the `element` option's result). */
  #target: HTMLElement | null = null;
  #preferred: OverlaySide = "top";
  #edge: OverlayEdge = "center";
  #anchored = false;
  #listening = false;
  #previousAnchorName = "";
  #appliedAnchorName = "";

  constructor(host: ReactiveControllerHost & HTMLElement, options: AnchorPositionOptions) {
    this.#host = host;
    this.#options = options;
    counter += 1;
    this.#name = `--${options.prefix}-${counter}`;
    host.addController(this);
  }

  /**
   * Attaches the popover to `anchor` on the preferred `placement` side with `align` (default
   * `center`). Call before showing the popover, then {@link update} once it is rendered.
   */
  attach(anchor: HTMLElement, placement: OverlayPlacement, align: OverlayAlign = "center"): void {
    this.detach();
    const target = this.#options.element ? this.#options.element() : this.#host;
    if (!target) {
      return;
    }
    this.#target = target;
    this.#anchor = anchor;
    this.#preferred = resolveSide(anchor, placement);
    this.#edge = resolveEdge(anchor, this.#preferred, align);
    this.#setEdge(this.#edge);
    this.#anchored =
      overlaySupport.anchorPositioning && anchor.getRootNode() === target.getRootNode();
    this.#options.setState("anchored", this.#anchored);
    this.#options.setState("fallback", !this.#anchored);
    this.#setSide(this.#preferred);

    if (this.#anchored) {
      const previous = anchor.style.getPropertyValue("anchor-name").trim();
      this.#previousAnchorName = previous;
      this.#appliedAnchorName =
        previous && previous !== "none" ? `${previous}, ${this.#name}` : this.#name;
      anchor.style.setProperty("anchor-name", this.#appliedAnchorName);
      target.style.setProperty("position-anchor", this.#name);
    } else {
      this.#listening = true;
      window.addEventListener("scroll", this.#handleViewportChange, {
        capture: true,
        passive: true,
      });
      window.addEventListener("resize", this.#handleViewportChange, { passive: true });
    }
  }

  /** Recomputes the JS fallback position; a no-op with CSS Anchor Positioning. */
  update(): void {
    const anchor = this.#anchor;
    const target = this.#target;
    if (!anchor || !target || this.#anchored) {
      return;
    }

    target.style.setProperty("--_x", "0px");
    target.style.setProperty("--_y", "0px");
    const anchorRect = anchor.getBoundingClientRect();
    const viewport = {
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight,
    };

    let side = this.#preferred;
    let box = this.#measure(target, side, anchorRect);
    if (!fitsMainAxis(side, box, viewport)) {
      const opposite = OPPOSITE[side];
      const flipped = this.#measure(target, opposite, anchorRect);
      if (fitsMainAxis(opposite, flipped, viewport)) {
        side = opposite;
        box = flipped;
      } else {
        box = this.#measure(target, side, anchorRect);
      }
    }

    let { x, y } = box;
    if (side === "top" || side === "bottom") {
      x = clamp(x, 0, viewport.width - box.width);
    } else {
      y = clamp(y, 0, viewport.height - box.height);
    }
    target.style.setProperty("--_x", `${x}px`);
    target.style.setProperty("--_y", `${y}px`);
  }

  /** Stops following viewport changes while keeping the last position (exit transitions). */
  release(): void {
    if (this.#listening) {
      this.#listening = false;
      window.removeEventListener("scroll", this.#handleViewportChange, { capture: true });
      window.removeEventListener("resize", this.#handleViewportChange);
    }
  }

  /** Detaches from the anchor, restoring its `anchor-name` and clearing the popover's position. */
  detach(): void {
    this.release();
    const anchor = this.#anchor;
    if (!anchor) {
      return;
    }
    if (
      this.#anchored &&
      anchor.style.getPropertyValue("anchor-name").trim() === this.#appliedAnchorName
    ) {
      if (this.#previousAnchorName) {
        anchor.style.setProperty("anchor-name", this.#previousAnchorName);
      } else {
        anchor.style.removeProperty("anchor-name");
      }
    }
    const target = this.#target;
    if (target) {
      for (const property of ["position-anchor", "--_x", "--_y"]) {
        target.style.removeProperty(property);
      }
      if (target.getAttribute("style") === "") {
        target.removeAttribute("style");
      }
    }
    this.#options.setState("anchored", false);
    this.#options.setState("fallback", false);
    this.#setSide(null);
    this.#setEdge(null);
    this.#anchor = null;
    this.#target = null;
  }

  hostDisconnected(): void {
    this.detach();
  }

  readonly #handleViewportChange = (): void => {
    if (this.#target?.matches(":popover-open")) {
      this.update();
    }
  };

  #setSide(side: OverlaySide | null): void {
    for (const candidate of SIDES) {
      this.#options.setState(`side-${candidate}`, candidate === side);
    }
  }

  #setEdge(edge: OverlayEdge | null): void {
    for (const candidate of EDGES) {
      this.#options.setState(`align-${candidate}`, candidate === edge);
    }
  }

  /** Margin-box geometry of the popover placed on `side` of the anchor. */
  #measure(target: HTMLElement, side: OverlaySide, anchor: DOMRect): Box {
    this.#setSide(side);
    const style = getComputedStyle(target);
    const width =
      target.offsetWidth +
      Number.parseFloat(style.marginLeft) +
      Number.parseFloat(style.marginRight);
    const height =
      target.offsetHeight +
      Number.parseFloat(style.marginTop) +
      Number.parseFloat(style.marginBottom);
    const edge = this.#edge;
    const alignedX =
      edge === "left"
        ? anchor.left
        : edge === "right"
          ? anchor.right - width
          : anchor.left + anchor.width / 2 - width / 2;
    const alignedY =
      edge === "top"
        ? anchor.top
        : edge === "bottom"
          ? anchor.bottom - height
          : anchor.top + anchor.height / 2 - height / 2;

    switch (side) {
      case "top":
        return { x: alignedX, y: anchor.top - height, width, height };
      case "bottom":
        return { x: alignedX, y: anchor.bottom, width, height };
      case "left":
        return { x: anchor.left - width, y: alignedY, width, height };
      case "right":
        return { x: anchor.right, y: alignedY, width, height };
    }
  }
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function resolveSide(anchor: HTMLElement, placement: OverlayPlacement): OverlaySide {
  if (placement === "top" || placement === "bottom") {
    return placement;
  }
  const rtl = getComputedStyle(anchor).direction === "rtl";
  if (placement === "start") {
    return rtl ? "right" : "left";
  }
  return rtl ? "left" : "right";
}

function resolveEdge(anchor: HTMLElement, side: OverlaySide, align: OverlayAlign): OverlayEdge {
  if (align === "center") {
    return "center";
  }
  if (side === "left" || side === "right") {
    return align === "start" ? "top" : "bottom";
  }
  const rtl = getComputedStyle(anchor).direction === "rtl";
  return (align === "start") !== rtl ? "left" : "right";
}

function fitsMainAxis(
  side: OverlaySide,
  box: Box,
  viewport: { width: number; height: number },
): boolean {
  switch (side) {
    case "top":
      return box.y >= 0;
    case "bottom":
      return box.y + box.height <= viewport.height;
    case "left":
      return box.x >= 0;
    case "right":
      return box.x + box.width <= viewport.width;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}
