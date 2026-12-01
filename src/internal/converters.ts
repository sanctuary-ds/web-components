import type { ComplexAttributeConverter } from "lit";

/**
 * Lit attribute converter mapping a removed attribute (`null`) to `fallback`.
 *
 * Converters only run for attribute changes. Programmatic `null`/`undefined`
 * assignments bypass them, so components keep matching `?? fallback` guards
 * where they read these properties.
 */
export function stringOrDefault(fallback: string): ComplexAttributeConverter<string> {
  return {
    fromAttribute: (value: string | null): string => value ?? fallback,
  };
}

/** Attribute converter mapping a removed attribute to an empty string. */
export const nonNullString: ComplexAttributeConverter<string> = stringOrDefault("");
