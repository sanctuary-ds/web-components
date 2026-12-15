let lockCount = 0;
let saved: { overflow: string; scrollbarGutter: string } | null = null;

/**
 * Locks page scrolling on `<html>` while at least one caller holds a lock, so stacked
 * modal dialogs share one lock. Reserves the scrollbar gutter when the page has a visible
 * scrollbar to avoid a layout shift. Returns an idempotent release function.
 */
export function lockPageScroll(): () => void {
  const root = document.documentElement;
  if (lockCount === 0) {
    saved = { overflow: root.style.overflow, scrollbarGutter: root.style.scrollbarGutter };
    const hasScrollbar = window.innerWidth > root.clientWidth;
    root.style.overflow = "hidden";
    if (hasScrollbar && !saved.scrollbarGutter) {
      root.style.scrollbarGutter = "stable";
    }
  }
  lockCount += 1;

  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    lockCount -= 1;
    if (lockCount === 0 && saved) {
      root.style.overflow = saved.overflow;
      root.style.scrollbarGutter = saved.scrollbarGutter;
      saved = null;
    }
  };
}
