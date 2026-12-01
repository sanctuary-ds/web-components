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

function radioValue(radio: SanRadio): string {
  return radio.value ?? "";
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

  protected override getFormValue(): FormValue {
    return this.value ? this.value : null;
  }

  protected override getFormValidity(): FormValidityInput {
    if (!this.required || this.value) {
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

  #getRadios(): SanRadio[] {
    return Array.from(this.querySelectorAll("san-radio")).filter(
      (radio): radio is SanRadio =>
        isRadio(radio) && radio.parentElement?.closest("san-radio-group") === this,
    );
  }

  #isSelectable(radio: SanRadio): boolean {
    return !this.isDisabled && !radio.disabled;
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

  /** Pushes checked state, size, availability, and the roving tab stop down to the radios. */
  #syncRadios(): void {
    const radios = this.#getRadios();
    const checked = this.#checkedRadio(radios);
    const tabStop = this.#tabStop(radios);
    const size = this.size ?? "md";

    for (const radio of radios) {
      radio.checked = radio === checked;
      radio.size = size;
      radio.tabIndex = radio === tabStop ? 0 : -1;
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
    if (!this.#isSelectable(radio)) {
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
    if (!current) {
      return;
    }

    if (event.key === " ") {
      event.preventDefault();
      this.#select(current);
      return;
    }

    const rtl = getComputedStyle(this).direction === "rtl";
    const horizontalFlip = rtl && (event.key === "ArrowLeft" || event.key === "ArrowRight");
    let step = NEXT_KEYS.has(event.key) ? 1 : PREVIOUS_KEYS.has(event.key) ? -1 : 0;
    if (step === 0) {
      return;
    }
    if (horizontalFlip) {
      step = -step;
    }

    const enabled = this.#getRadios().filter((radio) => this.#isSelectable(radio));
    if (enabled.length === 0) {
      return;
    }
    event.preventDefault();
    const index = enabled.indexOf(current);
    const start = index === -1 ? (step > 0 ? -1 : 0) : index;
    const next = enabled[(start + step + enabled.length) % enabled.length];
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
