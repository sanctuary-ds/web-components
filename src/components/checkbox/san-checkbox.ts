import {
  type CSSResultGroup,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
} from "lit";
import { live } from "lit/directives/live.js";
import { fieldShellStyles } from "../../internal/field-shell.styles.js";
import {
  FormControlController,
  type FormValidityInput,
  type FormValue,
} from "../../internal/form-control-controller.js";
import { FormControlElement } from "../../internal/form-control-element.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { checkboxStyles } from "./san-checkbox.styles.js";

/** Size scale of `<san-checkbox>`. */
export type CheckboxSize = "sm" | "md" | "lg";

type CheckboxSlotName = "label" | "hint" | "error";

/** Form state snapshot stored for browser restore. */
type CheckboxFormState = "checked" | "unchecked";

const DEFAULT_VALUE = "on";

// Converters only run for attribute changes. Programmatic assignment of `null`/`undefined`
// bypasses them, so the `?? ""` / `?? DEFAULT_VALUE` guards below are intentional.
const nonNullString = {
  fromAttribute: (value: string | null): string => value ?? "",
};

const valueOrDefault = {
  fromAttribute: (value: string | null): string => value ?? DEFAULT_VALUE,
};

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

function renderIndicator(indeterminate: boolean) {
  const path = indeterminate ? "M4 8H12" : "M3.75 8.25L6.75 11.25L12.25 4.75";
  return svg`<svg
    class="indicator"
    part="indicator"
    data-mark=${indeterminate ? "dash" : "check"}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
  >
    <path d=${path} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
  </svg>`;
}

/**
 * Form-associated checkbox with built-in label, helper text, tri-state
 * (`indeterminate`) support, and interaction-aware constraint validation.
 *
 * @tagname san-checkbox
 * @summary Self-contained form-associated checkbox with Sanctuary glazing and 3-layer validation.
 *
 * @slot label - Custom label content overriding the `label` attribute text.
 * @slot hint - Custom helper text overriding the `hint` attribute text.
 * @slot error - Custom error content overriding the `error` attribute and native validation message.
 *
 * @csspart field - Outer vertical stack wrapping the choice row and footer.
 * @csspart control - Internal `<label>` row wrapping the box and label text.
 * @csspart box - Container sizing the indicator box and its minimum hit target.
 * @csspart input - Native `<input type="checkbox">` drawn as the box.
 * @csspart indicator - Check or dash mark rendered over the box.
 * @csspart label - Label text container.
 * @csspart footer - Footer row wrapping error and hint messages.
 * @csspart error - Error message container linked to `aria-describedby` only while visible.
 * @csspart hint - Helper text container linked to `aria-describedby` when present.
 *
 * @fires input - Native composed `Event` dispatched when the user toggles the checkbox.
 * @fires change - Composed `Event` dispatched when the user toggles the checkbox.
 *
 * @cssprop [--san-checkbox-size=var(--san-size-icon-md)] - Box size (`--san-size-icon-sm` on `sm`, `--san-size-icon-lg` on `lg`).
 * @cssprop [--san-checkbox-target-size=var(--san-size-control-xs)] - Minimum in-flow hit target around the box; raise to var(--san-size-target-min) for touch-first layouts.
 * @cssprop [--san-checkbox-radius=var(--san-radius-xs)] - Box corner radius (`--san-radius-sm` on `lg`).
 * @cssprop [--san-checkbox-gap=var(--san-space-2)] - Gap between box and label text.
 * @cssprop [--san-checkbox-bg=var(--san-surface)] - Unchecked box background.
 * @cssprop [--san-checkbox-border=var(--san-border-strong)] - Unchecked box border color.
 * @cssprop [--san-checkbox-border-hover=var(--san-text-muted)] - Unchecked box border color on hover.
 * @cssprop [--san-checkbox-checked-bg=var(--san-glaze-bg)] - Checked or indeterminate box fill.
 * @cssprop [--san-checkbox-checked-bg-hover=var(--san-glaze-bg-hover)] - Checked or indeterminate box fill on hover.
 * @cssprop [--san-checkbox-checked-border=var(--san-checkbox-checked-bg)] - Checked or indeterminate box border color.
 * @cssprop [--san-checkbox-checked-fg=var(--san-glaze-fg)] - Check and dash mark color.
 * @cssprop [--san-checkbox-label-font=var(--san-type-body-md)] - Typography shorthand for the label text.
 * @cssprop [--san-checkbox-label-color=var(--san-text)] - Label text color.
 */
export class SanCheckbox extends FormControlElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit's observedAttributes getter relies on dynamic `this` via `super` to finalize the subclass.
    return [...super.observedAttributes, "aria-label"];
  }

  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    fieldShellStyles,
    checkboxStyles,
  ];

  static override properties: PropertyDeclarations = {
    ...FormControlElement.properties,
    // Custom accessor tracks dirty checkedness; the `checked` attribute is handled in
    // attributeChangedCallback as `defaultChecked`.
    checked: { type: Boolean, noAccessor: true },
    indeterminate: { type: Boolean, reflect: true },
    value: { type: String, converter: valueOrDefault },
    label: { type: String, converter: nonNullString },
    hint: { type: String, converter: nonNullString },
    error: { type: String, converter: nonNullString },
    size: { type: String, reflect: true },
  };

  /** Shows a mixed (dash) mark and exposes `aria-checked="mixed"`; cleared when the user toggles. */
  declare indeterminate: boolean;

  /** Value submitted with the owning `<form>` while checked. Defaults to `"on"`. */
  declare value: string;

  /** Visible label text associated with the internal checkbox. */
  declare label: string;

  /** Helper text displayed below the checkbox and linked via `aria-describedby`. */
  declare hint: string;

  /** Explicit error message displayed immediately (e.g., from schema or server validation). */
  declare error: string;

  /** Size preset controlling box size and label typography. */
  declare size: CheckboxSize;

  #checked = false;
  #dirtyChecked = false;
  #slotPresence: Record<CheckboxSlotName, boolean> = {
    label: false,
    hint: false,
    error: false,
  };

  constructor() {
    super();
    this.indeterminate = false;
    this.value = DEFAULT_VALUE;
    this.label = "";
    this.hint = "";
    this.error = "";
    this.size = "md";
    this.addEventListener("click", this.#handleHostClick);
  }

  /**
   * Current checkedness. Does not reflect to the `checked` attribute; setting it
   * marks the control dirty so later `checked` attribute changes no longer apply.
   */
  get checked(): boolean {
    return this.#checked;
  }

  set checked(next: boolean) {
    this.#dirtyChecked = true;
    this.#writeChecked(Boolean(next));
  }

  /** Initial checkedness restored on form reset; reflects the `checked` attribute. */
  get defaultChecked(): boolean {
    return this.hasAttribute("checked");
  }

  set defaultChecked(value: boolean) {
    this.toggleAttribute("checked", Boolean(value));
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    if (name === "checked") {
      if (!this.#dirtyChecked) {
        this.#writeChecked(newVal !== null);
      }
      return;
    }

    super.attributeChangedCallback(name, oldVal, newVal);
    if (name === "aria-label") {
      this.requestUpdate();
    }
  }

  protected override getFormValue(): FormValue {
    return this.checked ? (this.value ?? DEFAULT_VALUE) : null;
  }

  protected override getFormState(): FormValue {
    const state: CheckboxFormState = this.checked ? "checked" : "unchecked";
    return state;
  }

  protected override getFormValidity(): FormValidityInput {
    return FormControlController.fromNativeControl(this.#inputElement);
  }

  protected override getValidationAnchor(): HTMLElement | null {
    return this.#inputElement;
  }

  protected override resetFormControl(): void {
    this.#dirtyChecked = false;
    this.#writeChecked(this.defaultChecked);
    const input = this.#inputElement;
    if (input) {
      input.checked = this.defaultChecked;
    }
  }

  protected override restoreFormState(state: string | File | FormData | null): void {
    if (state === "checked" || state === "unchecked") {
      this.checked = state === "checked";
    }
  }

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    super.willUpdate(changedProperties);

    if (!this.hasUpdated) {
      const children = Array.from(this.children);
      for (const name of Object.keys(this.#slotPresence) as CheckboxSlotName[]) {
        this.#slotPresence[name] = children.some((child) => child.getAttribute("slot") === name);
      }
    }

    this.setCustomState("checked", this.checked);
    this.setCustomState("indeterminate", this.indeterminate);
    this.#syncExplicitErrorState();
  }

  get #inputElement(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>("input[part='input']") ?? null;
  }

  get #hasExplicitError(): boolean {
    return (this.error ?? "").trim().length > 0 || this.#slotPresence.error;
  }

  get #hasVisibleError(): boolean {
    return !this.isDisabled && (this.#hasExplicitError || this.showError);
  }

  /** Writes checkedness without touching the dirty flag. */
  #writeChecked(next: boolean): void {
    const oldValue = this.#checked;
    this.#checked = next;
    this.requestUpdate("checked", oldValue);
  }

  #syncExplicitErrorState(): void {
    this.setCustomState("error", !this.isDisabled && this.#hasExplicitError);
  }

  /** Forwards activation targeting the host itself (`click()`, external `<label for>`). */
  readonly #handleHostClick = (event: MouseEvent): void => {
    if (event.composedPath()[0] !== this || this.isDisabled) {
      return;
    }
    this.#inputElement?.click();
  };

  readonly #handleInput = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    // A user toggle goes through the public setter so it sets dirty checkedness like native.
    this.checked = input.checked;
    this.indeterminate = false;
    this.formControl.markCommitted();
    this.formControl.sync();
  };

  readonly #handleChange = (): void => {
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  };

  readonly #handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const name = slot.name as CheckboxSlotName;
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
        <label class="row" part="control">
          <span class="box" part="box">
            <input
              id="input"
              class="native-control"
              part="input"
              type="checkbox"
              .checked=${live(this.checked)}
              .indeterminate=${live(this.indeterminate)}
              ?disabled=${this.isDisabled}
              ?required=${this.required}
              aria-label=${fallbackAriaLabel}
              aria-invalid=${hasVisibleError ? "true" : "false"}
              aria-describedby=${describedBy}
              @input=${this.#handleInput}
              @change=${this.#handleChange}
            />
            ${renderIndicator(this.indeterminate)}
          </span>
          <span class="label" part="label" ?hidden=${!hasLabel}>
            <slot name="label" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.label ? nothing : label}
            ${this.required && hasLabel ? html`<span class="required-indicator" aria-hidden="true">*</span>` : nothing}
          </span>
        </label>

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
