import type { ReactiveController, ReactiveControllerHost } from "lit";
import { isDefaultSelected, SanOption } from "../components/option/san-option.js";
import type { FormValue } from "./form-control-controller.js";

export interface OptionListControllerOptions {
  /** Whether several options may be selected at once. */
  multiple: () => boolean;
  /** Called after the selection was applied or reconciled (sync form state, re-render). */
  onChange: () => void;
  /** Called after the selection was reconciled for observed option mutations. */
  onMutations?: (records: MutationRecord[]) => void;
}

/**
 * Shared selection model of the `<san-option>` descendants of a list-based form control
 * (`<san-select>`, `<san-combobox>`): option discovery, single or multiple selection with
 * values kept pending until options exist, reconciliation when options change, form reset to
 * the options selected at first connection, and form value/state (one string, or `FormData`
 * with the name repeated per value when multiple).
 *
 * Internal: not part of the public API.
 */
export class OptionListController implements ReactiveController {
  readonly #host: ReactiveControllerHost & HTMLElement;
  readonly #options: OptionListControllerOptions;
  readonly #observer: MutationObserver;
  #pendingValues: string[] | null = null;

  constructor(host: ReactiveControllerHost & HTMLElement, options: OptionListControllerOptions) {
    this.#host = host;
    this.#options = options;
    this.#observer = new MutationObserver((records) => this.#handleMutations(records));
    host.addController(this);
  }

  hostConnected(): void {
    this.#observer.observe(this.#host, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["value", "selected", "disabled"],
    });
  }

  hostDisconnected(): void {
    this.#observer.disconnect();
  }

  /** All `<san-option>` descendants, in document order. */
  options(): SanOption[] {
    return [...this.#host.querySelectorAll("san-option")].filter(
      (option): option is SanOption => option instanceof SanOption,
    );
  }

  /** Options that are not disabled. */
  enabledOptions(): SanOption[] {
    return this.options().filter((option) => !option.disabled);
  }

  /** Selected options, in document order. */
  get selectedOptions(): SanOption[] {
    return this.options().filter((option) => option.selected);
  }

  /**
   * Values of the selected options. While there are no options yet, values assigned through
   * the setter are held pending (and not reported here) until {@link sync} finds options.
   */
  get values(): string[] {
    return this.selectedOptions.map((option) => option.value);
  }

  /**
   * Selects exactly `values` (the first match when single). Without options the values are
   * held pending and applied by the next {@link sync} that finds options.
   */
  set values(values: string[]) {
    const options = this.options();
    if (options.length === 0) {
      this.#pendingValues = [...values];
      return;
    }
    this.#pendingValues = null;
    const wanted = new Set(values);
    const multiple = this.#options.multiple();
    let taken = false;
    for (const option of options) {
      const on: boolean = wanted.has(option.value) && (multiple || !taken);
      if (on) {
        taken = true;
      }
      option.selected = on;
    }
    this.#options.onChange();
  }

  /** Keeps one selected option (`keep`, else the last one). */
  enforceSingle(keep?: SanOption): void {
    const selected = this.selectedOptions;
    if (selected.length <= 1) {
      return;
    }
    const kept = keep ?? selected.at(-1);
    for (const option of selected) {
      if (option !== kept) {
        option.selected = false;
      }
    }
  }

  /** Reconciles the selection after options appeared, changed or were removed. */
  sync(preferred?: SanOption): void {
    if (this.#pendingValues && this.options().length > 0) {
      this.values = this.#pendingValues;
      return;
    }
    if (!this.#options.multiple()) {
      this.enforceSingle(preferred);
    }
    this.#options.onChange();
  }

  /** Restores the options selected at first connection. */
  reset(): void {
    this.#pendingValues = null;
    for (const option of this.options()) {
      option.selected = isDefaultSelected(option);
    }
    if (!this.#options.multiple()) {
      this.enforceSingle();
    }
  }

  /** Submitted value: the selected value, or `FormData` repeating `name` when multiple. */
  formValue(name: string): FormValue {
    if (this.#options.multiple() && !name) {
      return null;
    }
    return this.#serialize(name);
  }

  /** Restorable state: like {@link formValue}, under {@link stateName} when there is no name. */
  formState(name: string): FormValue {
    return this.#serialize(stateName(name));
  }

  /** Applies a state produced by {@link formState}; `File` and `null` states are ignored. */
  restore(state: string | File | FormData | null, name: string): void {
    if (typeof state === "string") {
      this.values = [state];
    } else if (state instanceof FormData) {
      this.values = state
        .getAll(stateName(name))
        .filter((entry): entry is string => typeof entry === "string");
    }
  }

  #serialize(name: string): FormValue {
    const values = this.values;
    if (values.length === 0) {
      return null;
    }
    if (!this.#options.multiple()) {
      return values[0] ?? null;
    }
    const data = new FormData();
    for (const value of values) {
      data.append(name, value);
    }
    return data;
  }

  #handleMutations(records: MutationRecord[]): void {
    let preferred: SanOption | undefined;
    for (const record of records) {
      const target = record.target;
      if (
        record.attributeName === "selected" &&
        target instanceof SanOption &&
        target.selected &&
        target.isConnected
      ) {
        preferred = target;
      }
    }
    this.sync(preferred);
    this.#options.onMutations?.(records);
  }
}

/** Entry name of a multiple form state: the field name, else `"value"`. */
export function stateName(name: string): string {
  return name || "value";
}
