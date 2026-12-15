let counter = 0;

/**
 * Document-unique id for ARIA id references (`aria-controls`, `aria-labelledby`, …)
 * between light DOM elements, e.g. `san-tab-3`.
 */
export function uniqueId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

/** Returns the element's id, assigning a generated one first when it has none. */
export function ensureId(element: Element, prefix: string): string {
  if (!element.id) {
    element.id = uniqueId(prefix);
  }
  return element.id;
}
