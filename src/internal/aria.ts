/**
 * Whether `ElementInternals` reflects ARIA properties (`role`, `ariaSelected`, …).
 * When `false`, hosts fall back to writing the equivalent attributes on themselves.
 */
export const supportsInternalsAria: boolean =
  typeof ElementInternals !== "undefined" && "role" in ElementInternals.prototype;
