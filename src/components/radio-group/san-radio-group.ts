import {
  type CSSResultGroup,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
} from "lit";
import { fieldShellStyles } from "../../internal/field-shell.styles.js";
import type { FormValidityInput, FormValue } from "../../internal/form-control-controller.js";
import { FormControlElement } from "../../internal/form-control-element.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import type { SanRadio } from "../radio/san-radio.js";
import { radioGroupStyles } from "./san-radio-group.styles.js";

/** Size scale of `<san-radio-group>`, propagated to its radios. */
export type RadioGroupSize = "sm" | "md" | "lg";

/** Layout axis of `<san-radio-group>`. Arrow keys navigate in both directions on either axis. */
export type RadioGroupOrientation = "vertical" | "horizontal";

type RadioGroupSlotName = "label" | "hint" | "error";

// Converters only run for attribute changes. Programmatic assignment of `null`/`undefined`
// bypasses them, so the `?? ""` guards below are intentional.
const nonNullString = {
  fromAttribute: (value: string | null): string => value ?? "",
};

const NEXT_KEYS = new Set(["ArrowDown", "ArrowRight"]);
const PREVIOUS_KEYS = new Set(["ArrowUp", "ArrowLeft"]);

let valueMissingProbe: HTMLInputElement | null = null;

/** Browser-localized "select one of these options" message from a detached required radio. */
function valueMissingMessage(): string {
  if (!valueMissingProbe) {
    valueMissingProbe = document.createElement("input");
    valueMissingProbe.type = "radio";
    valueMissingProbe.required = true;
  }
  return valueMissingProbe.validationMessage;
}

function isRadio(node: Element): node is SanRadio {
  return node.localName === "san-radio";
}

/**
 * A `san-radio` whose class is not registered yet (a consumer using the class entry points
 * may define `san-radio-group` first) lacks the `SanRadio` API, so the group must not touch it.
 */
function isUpgraded(radio: SanRadio): boolean {
  return typeof radio.requestUpdate === "function";
}

/** Signed roving step for an arrow key (`0` for other keys); left/right flip under RTL. */
function arrowStep(arrow: string, rtl: boolean): number {
  const step = NEXT_KEYS.has(arrow) ? 1 : PREVIOUS_KEYS.has(arrow) ? -1 : 0;
  const horizontal = arrow === "ArrowLeft" || arrow === "ArrowRight";
  return rtl && horizontal ? -step : step;
}

function radioValue(radio: SanRadio): string {
  return radio.value ?? "on";
}

function hasAssignedContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      return true;
    }
    return node.nodeType === Node.TEXT_NODE && (node.textContent?.trim().length ?? 0) > 0;
  });
}

function renderAlertIcon() {
  return svg`<svg class="error-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5"></circle>
    <path d="M8 4.75V8.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
    <circle cx="8" cy="11.25" r="0.85" fill="currentColor"></circle>
  </svg>`;
}

/**
 * Form-associated single-choice group of `<san-radio>` options with built-in
 * label, helper text, roving keyboard focus, and interaction-aware validation.
 *
 * The group is the only form-associated element: it owns `name`, `value`,
 * `required`, validation, and the single submitted `FormData` entry.
 *
 * Options are identified by `value`. When several radios share a value, only the first one
 * (in document order) is an option: later duplicates are never checked, never focusable,
 * skipped by arrow navigation, and ignored for user selection. Radios not yet upgraded
 * (their `san-radio` definition is registered later) are ignored until it is defined.
 * Effectively disabled radios (own `disabled`, a disabled group, or `<fieldset disabled>`)
 * are not focusable, like native disabled radios.
 *
 * @tagname san-radio-group
 * @summary Self-contained form-associated radio group with Sanctuary glazing and 3-layer validation.
 *
 * @slot - `<san-radio>` options.
 * @slot label - Custom label content overriding the `label` attribute text.
 * @slot hint - Custom helper text overriding the `hint` attribute text.
 * @slot error - Custom error content overriding the `error` attribute and native validation message.
 *
 * @csspart field - Outer vertical stack wrapping the label, options, and footer.
 * @csspart label - Group label referenced by the radiogroup's `aria-labelledby`.
 * @csspart group - `role="radiogroup"` container laying out the options.
 * @csspart footer - Footer row wrapping error and hint messages.
 * @csspart error - Error message container linked to `aria-describedby` only while visible.
 * @csspart hint - Helper text container linked to `aria-describedby` when present.
 *
 * @fires input - Composed `Event` dispatched when the user selects a different option.
 * @fires change - Composed `Event` dispatched when the user selects a different option.
 *
 * @cssprop [--san-radio-group-gap=var(--san-space-1)] - Gap between options (`--san-space-4` inline gap when horizontal).
 * @cssprop [--san-radio-group-label-font=var(--san-type-label-md)] - Typography shorthand for the group label.
 * @cssprop [--san-radio-group-label-color=var(--san-text)] - Group label color.
 */
export class SanRadioGroup extends FormControlElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit's observedAttributes getter relies on dynamic `this` via `super` to finalize the subclass.
    return [...super.observedAttributes, "aria-label"];
  }

  // The group itself is never a focus target: `focus()` moves to the roving tab stop radio.
  static override shadowRootOptions: ShadowRootInit = {
    ...FormControlElement.shadowRootOptions,
    delegatesFocus: false,
  };

  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    fieldShellStyles,
    radioGroupStyles,
  ];

  static override properties: PropertyDeclarations = {
    ...FormControlElement.properties,
    // Custom accessor tracks a dirty value; the `value` attribute is handled in
    // attributeChangedCallback as `defaultValue`.
    value: { type: String, noAccessor: true },
    label: { type: String, converter: nonNullString },
    hint: { type: String, converter: nonNullString },
    error: { type: String, converter: nonNullString },
    size: { type: String, reflect: true },
    orientation: { type: String, reflect: true },
  };

  /** Visible group label referenced by the radiogroup. */
  declare label: string;

  /** Helper text displayed below the options and linked via `aria-describedby`. */
  declare hint: string;

  /** Explicit error message displayed immediately (e.g., from schema or server validation). */
  declare error: string;

  /** Size preset applied to the label typography and every child radio. */
  declare size: RadioGroupSize;

  /** Layout axis of the options; `horizontal` wraps. */
  declare orientation: RadioGroupOrientation;

  #value = "";
  #dirtyValue = false;
  #pendingUpgrade = false;
  #slotPresence: Record<RadioGroupSlotName, boolean> = {
    label: false,
    hint: false,
    error: false,
  };

  constructor() {
    super();
    this.label = "";
    this.hint = "";
    this.error = "";
    this.size = "md";
    this.orientation = "vertical";
    this.addEventListener("click", this.#handleClick);
    this.addEventListener("keydown", this.#handleKeyDown);
  }

  /**
   * Value of the selected option, or `""` when none is selected. Does not reflect
   * to the `value` attribute; setting it marks the group dirty so later `value`
   * attribute changes no longer apply.
   *
   * A value that matches no option is kept (an option added later becomes checked), but
   * it is not submitted and does not satisfy `required` until a matching option exists.
   * A value matching a disabled option is not submitted, like a checked disabled native radio.
   */
  get value(): string {
    return this.#value;
  }

  set value(next: string) {
    this.#dirtyValue = true;
    this.#writeValue(next ?? "");
  }

  /** Initial value restored on form reset; reflects the `value` attribute. */
  get defaultValue(): string {
    return this.getAttribute("value") ?? "";
  }

  set defaultValue(next: string) {
    this.setAttribute("value", next ?? "");
  }

  /** Focuses the radio holding the roving tab stop. */
  override focus(options?: FocusOptions): void {
    const target = this.#tabStop(this.#getRadios());
    if (target) {
      target.focus(options);
    }
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    if (name === "value") {
      if (!this.#dirtyValue) {
        this.#writeValue(newVal ?? "");
      }
      return;
    }

    super.attributeChangedCallback(name, oldVal, newVal);
    if (name === "aria-label") {
      this.requestUpdate();
    }
  }

  // Like native radios, submission and `required` follow the option actually checked, not
  // the raw `value`: an orphan value (no matching option yet) submits nothing and leaves
  // `valueMissing`; a checked disabled option is not submitted but still satisfies `required`.
  protected override getFormValue(): FormValue {
    const checked = this.#checkedRadio(this.#getRadios());
    return checked && !checked.disabled ? this.value : null;
  }

  protected override getFormValidity(): FormValidityInput {
    if (!this.required || this.#checkedRadio(this.#getRadios())) {
      return {};
    }
    return {
      flags: { valueMissing: true },
      message: valueMissingMessage(),
      anchor: this.#firstEnabled(this.#getRadios()) ?? undefined,
    };
  }

  protected override getValidationAnchor(): HTMLElement | null {
    return this.#firstEnabled(this.#getRadios());
  }

  protected override resetFormControl(): void {
    this.#dirtyValue = false;
    this.#writeValue(this.defaultValue);
  }

  protected override restoreFormState(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.value = state;
    }
  }

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    super.willUpdate(changedProperties);

    if (!this.hasUpdated) {
      const children = Array.from(this.children);
      for (const name of Object.keys(this.#slotPresence) as RadioGroupSlotName[]) {
        this.#slotPresence[name] = children.some((child) => child.getAttribute("slot") === name);
      }
    }

    this.#syncExplicitErrorState();
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    super.updated(changedProperties);
    this.#syncRadios();
  }

  get #hasExplicitError(): boolean {
    return (this.error ?? "").trim().length > 0 || this.#slotPresence.error;
  }

  get #hasVisibleError(): boolean {
    return !this.isDisabled && (this.#hasExplicitError || this.showError);
  }

  /** Every upgraded radio owned by this group, including later duplicates of a value. */
  #getAllRadios(): SanRadio[] {
    return Array.from(this.querySelectorAll("san-radio")).filter(
      (radio): radio is SanRadio =>
        isRadio(radio) &&
        isUpgraded(radio) &&
        radio.parentElement?.closest("san-radio-group") === this,
    );
  }

  /** The group's options: owned radios, keeping only the first one of each value. */
  #getRadios(): SanRadio[] {
    const seen = new Set<string>();
    return this.#getAllRadios().filter((radio) => {
      const value = radioValue(radio);
      if (seen.has(value)) {
        return false;
      }
      seen.add(value);
      return true;
    });
  }

  #isSelectable(radio: SanRadio): boolean {
    return !this.isDisabled && !radio.disabled;
  }

  /** Whether the radio is an option (not a later duplicate value) and currently selectable. */
  #canSelect(radio: SanRadio, options: readonly SanRadio[] = this.#getRadios()): boolean {
    return options.includes(radio) && this.#isSelectable(radio);
  }

  #firstEnabled(radios: readonly SanRadio[]): SanRadio | null {
    return radios.find((radio) => this.#isSelectable(radio)) ?? null;
  }

  #checkedRadio(radios: readonly SanRadio[]): SanRadio | null {
    const value = this.value;
    return value ? (radios.find((radio) => radioValue(radio) === value) ?? null) : null;
  }

  #tabStop(radios: readonly SanRadio[]): SanRadio | null {
    const checked = this.#checkedRadio(radios);
    if (checked && this.#isSelectable(checked)) {
      return checked;
    }
    return this.#firstEnabled(radios);
  }

  /** Writes the value without touching the dirty flag. */
  #writeValue(next: string): void {
    const oldValue = this.#value;
    this.#value = next;
    this.requestUpdate("value", oldValue);
  }

  /** Re-syncs once `san-radio` is defined if some radios are still un-upgraded. */
  #syncAfterUpgrade(): void {
    if (this.#pendingUpgrade || !this.querySelector("san-radio:not(:defined)")) {
      return;
    }
    this.#pendingUpgrade = true;
    void customElements.whenDefined("san-radio").then(() => {
      this.#pendingUpgrade = false;
      this.requestUpdate();
    });
  }

  /** Pushes checked state, size, availability, and the roving tab stop down to the radios. */
  #syncRadios(): void {
    this.#syncAfterUpgrade();
    const options = this.#getRadios();
    const checked = this.#checkedRadio(options);
    const tabStop = this.#tabStop(options);
    const size = this.size ?? "md";

    for (const radio of this.#getAllRadios()) {
      radio.checked = radio === checked;
      radio.size = size;
      // Unavailable radios (and duplicate values) are not focusable, like native disabled
      // radios: a click must not move focus onto them and seed arrow navigation.
      if (this.#canSelect(radio, options)) {
        radio.tabIndex = radio === tabStop ? 0 : -1;
      } else {
        radio.removeAttribute("tabindex");
      }
      // Group availability (host `disabled` or `<fieldset disabled>`) is derived by the radio.
      radio.requestUpdate();
    }
  }

  #syncExplicitErrorState(): void {
    this.setCustomState("error", !this.isDisabled && this.#hasExplicitError);
  }

  #findRadio(event: Event): SanRadio | null {
    for (const node of event.composedPath()) {
      if (node === this) {
        return null;
      }
      if (node instanceof Element && isRadio(node)) {
        return node.parentElement?.closest("san-radio-group") === this ? node : null;
      }
    }
    return null;
  }

  #select(radio: SanRadio): void {
    if (!this.#canSelect(radio)) {
      return;
    }
    const next = radioValue(radio);
    if (next === this.value) {
      return;
    }

    this.value = next;
    this.formControl.markCommitted();
    this.formControl.sync();
    // Listeners of `input`/`change` observe the new checked state synchronously.
    this.#syncRadios();
    this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  readonly #handleClick = (event: MouseEvent): void => {
    const radio = this.#findRadio(event);
    if (radio) {
      this.#select(radio);
    }
  };

  readonly #handleKeyDown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const current = this.#findRadio(event);
    // Keys from a radio that cannot be selected (disabled, or a duplicate value) do nothing.
    if (!current || !this.#canSelect(current)) {
      return;
    }

    if (event.key === " ") {
      event.preventDefault();
      this.#select(current);
      return;
    }

    const step = arrowStep(event.key, getComputedStyle(this).direction === "rtl");
    if (step === 0) {
      return;
    }

    event.preventDefault();
    const enabled = this.#getRadios().filter((radio) => this.#isSelectable(radio));
    // `current` is selectable (checked above), so it is always in `enabled`.
    const index = enabled.indexOf(current);
    const next = enabled[(index + step + enabled.length) % enabled.length];
    if (next) {
      next.focus();
      this.#select(next);
    }
  };

  readonly #handleDefaultSlotChange = (): void => {
    this.#syncRadios();
    this.formControl.sync();
  };

  readonly #handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const name = slot.name as RadioGroupSlotName;
    const next = hasAssignedContent(slot);
    if (next !== this.#slotPresence[name]) {
      this.#slotPresence[name] = next;
      // Error slot changes affect host :state(error) immediately without waiting for render.
      if (name === "error") {
        this.#syncExplicitErrorState();
      }
      this.requestUpdate();
    }
  };

  protected override render() {
    const label = this.label ?? "";
    const hint = this.hint ?? "";
    const error = this.error ?? "";
    const hasLabel = this.#slotPresence.label || label.trim().length > 0;
    const hasHint = this.#slotPresence.hint || hint.trim().length > 0;
    const hasVisibleError = this.#hasVisibleError;
    const errorMessage = error.trim() || (this.showError ? this.validationMessage : "");

    const describedByIds: string[] = [];
    if (hasVisibleError) {
      describedByIds.push("error");
    }
    if (hasHint) {
      describedByIds.push("hint");
    }
    const describedBy = describedByIds.length > 0 ? describedByIds.join(" ") : nothing;
    const fallbackAriaLabel = !hasLabel ? this.getAttribute("aria-label") || nothing : nothing;
    const showFooter = hasVisibleError || hasHint;

    return html`
      <div class="field" part="field">
        <div id="label" class="label" part="label" ?hidden=${!hasLabel}>
          <slot name="label" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.label ? nothing : label}
          ${this.required && hasLabel ? html`<span class="required-indicator" aria-hidden="true">*</span>` : nothing}
        </div>

        <div
          class="group"
          part="group"
          role="radiogroup"
          aria-labelledby=${hasLabel ? "label" : nothing}
          aria-label=${fallbackAriaLabel}
          aria-describedby=${describedBy}
          aria-required=${this.required ? "true" : nothing}
          aria-invalid=${hasVisibleError ? "true" : nothing}
          aria-disabled=${this.isDisabled ? "true" : nothing}
        >
          <slot @slotchange=${this.#handleDefaultSlotChange}></slot>
        </div>

        <div class="footer" part="footer" ?hidden=${!showFooter}>
          <div class="messages">
            <div id="error" class="error" part="error" ?hidden=${!hasVisibleError}>
              ${renderAlertIcon()}
              <span class="error-text"><slot name="error" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.error ? nothing : errorMessage}</span>
            </div>
            <div id="hint" class="hint" part="hint" ?hidden=${!hasHint}>
              <slot name="hint" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.hint ? nothing : hint}
            </div>
          </div>
        </div>
      </div>
    `;
  }
}
