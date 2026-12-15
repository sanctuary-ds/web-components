import {
  type CSSResultGroup,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
} from "lit";
import { live } from "lit/directives/live.js";
import { nonNullString } from "../../internal/converters.js";
import { fieldShellStyles } from "../../internal/field-shell.styles.js";
import {
  FormControlController,
  type FormValidityInput,
  type FormValue,
} from "../../internal/form-control-controller.js";
import { FormControlElement } from "../../internal/form-control-element.js";
import { stateLayerStyles } from "../../internal/state-layer.styles.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { textFieldStyles } from "./san-text-field.styles.js";

/** Visual container style of `<san-text-field>`. */
export type TextFieldVariant = "outlined" | "filled";

/** Size scale of `<san-text-field>`. */
export type TextFieldSize = "sm" | "md" | "lg";

/** Single-line text input types supported by `<san-text-field>`. */
export type TextFieldType = "text" | "email" | "password" | "url" | "tel" | "search";

type TextFieldSlotName = "label" | "start" | "end" | "hint" | "error";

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

function renderClearIcon() {
  return svg`<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
  </svg>`;
}

function renderEyeIcon(visible: boolean) {
  if (visible) {
    return svg`<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.25 2.25L13.75 13.75" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
      <path d="M6.4 6.55A2.25 2.25 0 0 0 9.45 9.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
      <path d="M4.1 4.85C2.8 5.7 1.85 6.95 1.5 8C2.4 10.65 4.95 12.25 8 12.25C9.2 12.25 10.3 11.95 11.25 11.45M6.3 3.95C6.85 3.82 7.42 3.75 8 3.75C11.05 3.75 13.6 5.35 14.5 8C14.15 9.02 13.45 9.95 12.55 10.65" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"></path>
    </svg>`;
  }

  return svg`<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M1.5 8C2.4 5.35 4.95 3.75 8 3.75C11.05 3.75 13.6 5.35 14.5 8C13.6 10.65 11.05 12.25 8 12.25C4.95 12.25 2.4 10.65 1.5 8Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"></path>
    <circle cx="8" cy="8" r="2.25" stroke="currentColor" stroke-width="1.5"></circle>
  </svg>`;
}

/**
 * Form-associated single-line text input with built-in label, helper text,
 * interaction-aware constraint validation, clear button, and password toggle.
 *
 * @tagname san-text-field
 * @summary Self-contained form-associated text field with Sanctuary tokens and 3-layer validation.
 *
 * @slot label - Custom label content overriding the `label` attribute text.
 * @slot start - Leading icon or prefix adornment inside the control container.
 * @slot end - Trailing icon or suffix adornment inside the control container.
 * @slot hint - Custom helper text overriding the `hint` attribute text.
 * @slot error - Custom error content overriding the `error` attribute and native validation message.
 *
 * @csspart field - Outer vertical stack wrapping label, control, and footer.
 * @csspart label - Internal `<label>` associated with the native `<input>`.
 * @csspart control - Visual field container wrapping adornments, input, and action buttons.
 * @csspart start - Container wrapping the `start` slot.
 * @csspart input - Native `<input>` element.
 * @csspart clear-button - Built-in clear `<button type="button">` rendered when `clearable` and non-empty.
 * @csspart password-toggle - Built-in show/hide `<button type="button">` rendered when `type="password"` and `password-toggle` is set.
 * @csspart end - Container wrapping the `end` slot.
 * @csspart footer - Footer row wrapping error/hint messages and optional character counter.
 * @csspart error - Error message container linked to `aria-describedby` only while visible.
 * @csspart hint - Helper text container linked to `aria-describedby` when present.
 * @csspart counter - Character count indicator rendered when `show-counter` is set.
 *
 * @fires input - Native composed `InputEvent` dispatched on user typing or clear button activation.
 * @fires change - Composed `Event` dispatched when the user commits a value change or clears the field.
 *
 * @cssprop [--san-text-field-bg=var(--san-surface)] - Control background color (`--san-surface-sunken` for `filled`).
 * @cssprop [--san-text-field-border=var(--san-border-strong)] - Resting border color (`--san-border-subtle` for `filled`).
 * @cssprop [--san-text-field-border-hover=var(--san-text-muted)] - Hover border color.
 * @cssprop [--san-text-field-border-focus=var(--san-accent)] - Focused border and cast accent color.
 * @cssprop [--san-text-field-fg=var(--san-text)] - Input text color.
 * @cssprop [--san-text-field-placeholder-color=var(--san-text-subtle)] - Placeholder text color.
 * @cssprop [--san-text-field-radius=var(--san-radius-md)] - Control border radius (`--san-radius-sm` on `sm`).
 * @cssprop [--san-text-field-height=var(--san-size-control-md)] - Control minimum height (`--san-size-control-sm` on `sm`, `--san-size-control-lg` on `lg`).
 * @cssprop [--san-text-field-padding-inline=var(--san-space-3)] - Horizontal padding inside the control.
 * @cssprop [--san-text-field-gap=var(--san-space-2)] - Gap between adornments, input, and action buttons.
 * @cssprop [--san-text-field-font=var(--san-type-body-md)] - Typography shorthand for the input value.
 * @cssprop [--san-text-field-label-font=var(--san-type-label-md)] - Typography shorthand for the label.
 * @cssprop [--san-text-field-label-color=var(--san-text)] - Label text color.
 * @cssprop [--san-text-field-icon-size=var(--san-size-icon-md)] - Inline and block size of slotted `start`/`end` icons.
 */
export class SanTextField extends FormControlElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit's observedAttributes getter relies on dynamic `this` via `super` to finalize the subclass.
    return [...super.observedAttributes, "aria-label"];
  }

  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    fieldShellStyles,
    stateLayerStyles,
    textFieldStyles,
  ];

  static override properties: PropertyDeclarations = {
    ...FormControlElement.properties,
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    type: { type: String, reflect: true },
    value: { type: String, converter: nonNullString },
    label: { type: String, converter: nonNullString },
    hideLabel: { type: Boolean, attribute: "hide-label", reflect: true },
    placeholder: { type: String, converter: nonNullString },
    hint: { type: String, converter: nonNullString },
    error: { type: String, converter: nonNullString },
    readOnly: { type: Boolean, attribute: "readonly", reflect: true },
    minLength: { type: Number, attribute: "minlength" },
    maxLength: { type: Number, attribute: "maxlength" },
    pattern: { type: String, converter: nonNullString },
    autocomplete: { type: String, converter: nonNullString },
    inputMode: { type: String, attribute: "inputmode", converter: nonNullString },
    enterKeyHint: { type: String, attribute: "enterkeyhint", converter: nonNullString },
    autofocus: { type: Boolean, reflect: true },
    clearable: { type: Boolean, reflect: true },
    clearLabel: { type: String, attribute: "clear-label", converter: nonNullString },
    passwordToggle: { type: Boolean, attribute: "password-toggle", reflect: true },
    showCounter: { type: Boolean, attribute: "show-counter", reflect: true },
  };

  /** Visual style of the input container (`"outlined"` or `"filled"`). */
  declare variant: TextFieldVariant;

  /** Size preset controlling height, padding, radius, typography, and icon scale. */
  declare size: TextFieldSize;

  /** Native single-line input type (`text`, `email`, `password`, `url`, `tel`, `search`). */
  declare type: TextFieldType;

  /** Current text value of the field. Does not reflect to the `value` attribute. */
  declare value: string;

  /** Visible label text associated with the internal `<input>`. */
  declare label: string;

  /** Visually hides the label while keeping it accessible to screen readers. */
  declare hideLabel: boolean;

  /** Placeholder hint shown inside the `<input>` when empty. */
  declare placeholder: string;

  /** Helper text displayed below the control and linked via `aria-describedby`. */
  declare hint: string;

  /** Explicit error message displayed immediately (e.g., from schema or server validation). */
  declare error: string;

  /** Makes the field read-only, preserving value submission while barring constraint validation. */
  declare readOnly: boolean;

  /** Minimum allowed character count for native constraint validation. */
  declare minLength: number | undefined;

  /** Maximum allowed character count enforced by the native `<input>`. */
  declare maxLength: number | undefined;

  /** Regular expression pattern for native constraint validation. */
  declare pattern: string;

  /** Browser autofill hint forwarded to the internal `<input>`. */
  declare autocomplete: string;

  /** Virtual keyboard hint forwarded to the internal `<input>`. */
  declare inputMode: string;

  /** Virtual keyboard action key hint forwarded to the internal `<input>`. */
  declare enterKeyHint: string;

  /** Requests focus on the internal `<input>` when rendered. */
  declare autofocus: boolean;

  /** Displays a clear button whenever the field has a value and is editable. */
  declare clearable: boolean;

  /** Accessible label for the built-in clear button. */
  declare clearLabel: string;

  /** Displays a visibility toggle button when `type="password"`. */
  declare passwordToggle: boolean;

  /** Displays a live character counter in the footer (`len` or `len / maxLength`). */
  declare showCounter: boolean;

  #defaultValue = "";
  #hasCapturedDefault = false;
  #passwordVisible = false;
  #slotPresence: Record<TextFieldSlotName, boolean> = {
    label: false,
    start: false,
    end: false,
    hint: false,
    error: false,
  };

  constructor() {
    super();
    this.variant = "outlined";
    this.size = "md";
    this.type = "text";
    this.value = "";
    this.label = "";
    this.hideLabel = false;
    this.placeholder = "";
    this.hint = "";
    this.error = "";
    this.readOnly = false;
    this.pattern = "";
    this.autocomplete = "";
    this.inputMode = "";
    this.enterKeyHint = "";
    this.autofocus = false;
    this.clearable = false;
    this.clearLabel = "Clear";
    this.passwordToggle = false;
    this.showCounter = false;
  }

  /** Initial value restored when the owning `<form>` resets. */
  get defaultValue(): string {
    return this.#defaultValue;
  }

  set defaultValue(value: string) {
    this.#defaultValue = value;
    this.#hasCapturedDefault = true;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.#hasCapturedDefault) {
      this.#defaultValue = this.getAttribute("value") ?? this.value;
      this.#hasCapturedDefault = true;
    }
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    super.attributeChangedCallback(name, oldVal, newVal);
    if (name === "value") {
      this.#defaultValue = newVal ?? "";
      this.#hasCapturedDefault = true;
    } else if (name === "aria-label") {
      this.requestUpdate();
    }
  }

  /** Selects all text inside the internal `<input>`. */
  select(): void {
    this.#inputElement?.select();
  }

  /** Sets the text selection range inside the internal `<input>`. */
  setSelectionRange(
    start: number | null,
    end: number | null,
    direction?: "forward" | "backward" | "none",
  ): void {
    this.#inputElement?.setSelectionRange(start, end, direction);
  }

  protected override get isReadOnly(): boolean {
    return this.readOnly;
  }

  protected override getFormValue(): FormValue {
    return this.value ?? "";
  }

  protected override getFormValidity(): FormValidityInput {
    return FormControlController.fromNativeControl(this.#inputElement);
  }

  protected override getValidationAnchor(): HTMLElement | null {
    return this.#inputElement;
  }

  protected override resetFormControl(): void {
    this.value = this.#defaultValue;
    this.#passwordVisible = false;
    const input = this.#inputElement;
    if (input) {
      input.value = this.#defaultValue;
    }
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
      for (const name of Object.keys(this.#slotPresence) as TextFieldSlotName[]) {
        this.#slotPresence[name] = children.some((child) => child.getAttribute("slot") === name);
      }
    }

    if (changedProperties.has("type") && this.type !== "password") {
      this.#passwordVisible = false;
    }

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

  #syncExplicitErrorState(): void {
    this.setCustomState("error", !this.isDisabled && this.#hasExplicitError);
  }

  readonly #handleInput = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    this.value = input.value;
    this.formControl.markDirty();
    this.formControl.sync();
  };

  readonly #handleBlur = (): void => {
    this.formControl.markTouched();
  };

  readonly #handleChange = (): void => {
    this.formControl.sync();
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  };

  readonly #handleClear = (): void => {
    if (this.isDisabled || this.readOnly || (this.value ?? "").length === 0) {
      return;
    }
    this.value = "";
    const input = this.#inputElement;
    if (input) {
      input.value = "";
    }
    this.formControl.markDirty();
    this.formControl.sync();
    this.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        composed: true,
        inputType: "deleteContentBackward",
        data: null,
      }),
    );
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    input?.focus();
  };

  readonly #handlePasswordToggle = (): void => {
    if (this.isDisabled || this.type !== "password") {
      return;
    }
    this.#passwordVisible = !this.#passwordVisible;
    this.requestUpdate();
  };

  readonly #handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const name = slot.name as TextFieldSlotName;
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
    const value = this.value ?? "";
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
    const effectiveType = this.type === "password" && this.#passwordVisible ? "text" : this.type;
    const showClear = this.clearable && !this.isDisabled && !this.readOnly && value.length > 0;
    const showPasswordToggle = this.passwordToggle && this.type === "password";
    const showFooter = hasVisibleError || hasHint || this.showCounter;
    const counterText =
      this.maxLength != null && this.maxLength >= 0
        ? `${value.length} / ${this.maxLength}`
        : `${value.length}`;

    return html`
      <div class="field" part="field">
        <label
          class=${this.hideLabel ? "label sr-only" : "label"}
          part="label"
          for="input"
          ?hidden=${!hasLabel}
        >
          <slot name="label" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.label ? nothing : label}
          ${this.required && hasLabel ? html`<span class="required-indicator" aria-hidden="true">*</span>` : nothing}
        </label>

        <div class="control" part="control">
          <span class="start" part="start" ?hidden=${!this.#slotPresence.start}>
            <slot name="start" @slotchange=${this.#handleSlotChange}></slot>
          </span>

          <input
            id="input"
            class="native-control"
            part="input"
            type=${effectiveType}
            name=${this.name || nothing}
            .value=${live(value)}
            placeholder=${this.placeholder || nothing}
            ?disabled=${this.isDisabled}
            ?readonly=${this.readOnly}
            ?required=${this.required}
            ?autofocus=${this.autofocus}
            minlength=${this.minLength ?? nothing}
            maxlength=${this.maxLength ?? nothing}
            pattern=${this.pattern || nothing}
            autocomplete=${this.autocomplete || nothing}
            inputmode=${this.inputMode || nothing}
            enterkeyhint=${this.enterKeyHint || nothing}
            aria-label=${fallbackAriaLabel}
            aria-invalid=${hasVisibleError ? "true" : "false"}
            aria-describedby=${describedBy}
            @input=${this.#handleInput}
            @blur=${this.#handleBlur}
            @change=${this.#handleChange}
          />

          ${
            showClear
              ? html`
                <button
                  type="button"
                  class="action-button state-layer"
                  part="clear-button"
                  aria-label=${this.clearLabel || "Clear"}
                  @click=${this.#handleClear}
                >
                  ${renderClearIcon()}
                </button>
              `
              : nothing
          }

          ${
            showPasswordToggle
              ? html`
                <button
                  type="button"
                  class="action-button state-layer"
                  part="password-toggle"
                  ?disabled=${this.isDisabled}
                  aria-pressed=${this.#passwordVisible ? "true" : "false"}
                  aria-label=${this.#passwordVisible ? "Hide password" : "Show password"}
                  @click=${this.#handlePasswordToggle}
                >
                  ${renderEyeIcon(this.#passwordVisible)}
                </button>
              `
              : nothing
          }

          <span class="end" part="end" ?hidden=${!this.#slotPresence.end}>
            <slot name="end" @slotchange=${this.#handleSlotChange}></slot>
          </span>
        </div>

        <div class="footer" part="footer" ?hidden=${!showFooter}>
          <div class="messages">
            <div id="error" class="error" part="error" ?hidden=${!hasVisibleError}>
              ${renderAlertIcon()}
              <span class="error-text"><slot name="error" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.error ? nothing : errorMessage}</span>
            </div>
            <div id="hint" class="hint" part="hint" ?hidden=${!hasHint}>
              <slot name="hint" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.hint ? nothing : this.hint}
            </div>
          </div>

          ${
            this.showCounter
              ? html`<span class="counter" part="counter" aria-hidden="true">${counterText}</span>`
              : nothing
          }
        </div>
      </div>
    `;
  }
}
