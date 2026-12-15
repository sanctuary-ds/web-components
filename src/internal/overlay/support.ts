function detectPopoverHint(): boolean {
  if (typeof document === "undefined" || !("popover" in HTMLElement.prototype)) {
    return false;
  }
  const probe = document.createElement("div");
  probe.setAttribute("popover", "hint");
  return probe.popover === "hint";
}

function detectAnchorPositioning(): boolean {
  return (
    typeof CSS !== "undefined" &&
    CSS.supports("anchor-name: --a") &&
    CSS.supports("position-area: top")
  );
}

/**
 * Feature detection for the shared overlay base. Popover itself is Baseline Widely
 * available; `popover="hint"` and CSS Anchor Positioning are progressive enhancements.
 * Mutable so tests can exercise the fallbacks; read when an overlay connects or opens.
 */
export const overlaySupport = {
  /** `popover="hint"` (hint popovers that do not close `auto` popovers). */
  popoverHint: detectPopoverHint(),
  /** CSS Anchor Positioning (`anchor-name`, `position-anchor`, `position-area`). */
  anchorPositioning: detectAnchorPositioning(),
};
