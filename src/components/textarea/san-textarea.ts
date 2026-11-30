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
import { textareaStyles } from "./san-textarea.styles.js";

/** Visual container style of `<san-textarea>`. */
export type TextareaVariant = "outlined" | "filled";

/** Size scale of `<san-textarea>`. */
export type TextareaSize = "sm" | "md" | "lg";

/** Resize behavior supported by `<san-textarea>`. */
export type TextareaResize = "vertical" | "none" | "both" | "auto";

/** Line wrapping mode forwarded to the internal `<textarea>`. */
export type TextareaWrap = "soft" | "hard" | "off";

type TextareaSlotName = "label" | "hint" | "error";

const DEFAULT_ROWS = 3;

const nonNullString = {
  fromAttribute: (value: string | null): string => value ?? "",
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

/**
 * Form-associated multi-line text input with built-in label, helper text,
 * character counter, optional auto-sizing, and interaction-aware constraint validation.
 *
 * @tagname san-textarea
 * @summary Self-contained form-associated textarea with Sanctuary tokens and 3-layer validation.
 *
 * @slot label - Custom label content overriding the `label` attribute text.
 * @slot hint - Custom helper text overriding the `hint` attribute text.
 * @slot error - Custom error content overriding the `error` attribute and native validation message.
 *
 * @csspart field - Outer vertical stack wrapping label, control, and footer.
 * @csspart label - Internal `<label>` associated with the native `<textarea>`.
 * @csspart control - Visual field container wrapping the native `<textarea>`.
 * @csspart textarea - Native `<textarea>` element.
 * @csspart footer - Footer row wrapping error/hint messages and optional character counter.
 * @csspart error - Error message container linked to `aria-describedby` only while visible.
 * @csspart hint - Helper text container linked to `aria-describedby` when present.
 * @csspart counter - Character count indicator rendered when `show-counter` is set.
 *
 * @fires input - Native composed `InputEvent` dispatched on user typing.
 * @fires change - Composed `Event` dispatched when the user commits a value change.
 *
 * @cssprop [--san-textarea-bg=var(--san-surface)] - Control background color (`--san-surface-sunken` for `filled`).
 * @cssprop [--san-textarea-border=var(--san-border-strong)] - Resting border color (`--san-border-subtle` for `filled`).
 * @cssprop [--san-textarea-border-hover=var(--san-text-muted)] - Hover border color.
 * @cssprop [--san-textarea-border-focus=var(--san-accent)] - Focused border and cast accent color.
 * @cssprop [--san-textarea-fg=var(--san-text)] - Textarea text color.
 * @cssprop [--san-textarea-placeholder-color=var(--san-text-subtle)] - Placeholder text color.
 * @cssprop [--san-textarea-radius=var(--san-radius-md)] - Control border radius (`--san-radius-sm` on `sm`).
 * @cssprop [--san-textarea-padding-inline=var(--san-space-3)] - Horizontal padding inside the textarea.
 * @cssprop [--san-textarea-padding-block=var(--san-space-2)] - Vertical padding inside the textarea.
 * @cssprop [--san-textarea-min-height=calc(var(--_textarea-rows, 3) * 1lh + 2 * var(--san-space-2))] - Minimum block size when `resize="auto"` is active.
 * @cssprop [--san-textarea-max-height=none] - Maximum block size when `resize="auto"` is active.
 * @cssprop [--san-textarea-gap=var(--san-space-2)] - Gap inside the control container.
 * @cssprop [--san-textarea-font=var(--san-type-body-md)] - Typography shorthand for the textarea value.
 * @cssprop [--san-textarea-label-font=var(--san-type-label-md)] - Typography shorthand for the label.
 * @cssprop [--san-textarea-label-color=var(--san-text)] - Label text color.
 */
export class SanTextarea extends FormControlElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit's observedAttributes getter relies on dynamic `this` via `super` to finalize the subclass.
    return [...super.observedAttributes, "aria-label"];
  }

  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    fieldShellStyles,
    textareaStyles,
  ];

  static override properties: PropertyDeclarations = {
    ...FormControlElement.properties,
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    value: { type: String, converter: nonNullString, noAccessor: true },
    label: { type: String, converter: nonNullString },
    hideLabel: { type: Boolean, attribute: "hide-label", reflect: true },
    placeholder: { type: String, converter: nonNullString },
    hint: { type: String, converter: nonNullString },
    error: { type: String, converter: nonNullString },
    readOnly: { type: Boolean, attribute: "readonly", reflect: true },
    rows: { type: Number, reflect: true },
    resize: { type: String, reflect: true },
    wrap: { type: String, reflect: true },
    minLength: { type: Number, attribute: "minlength" },
    maxLength: { type: Number, attribute: "maxlength" },
    autocomplete: { type: String, converter: nonNullString },
    inputMode: { type: String, attribute: "inputmode", converter: nonNullString },
    enterKeyHint: { type: String, attribute: "enterkeyhint", converter: nonNullString },
    autofocus: { type: Boolean, reflect: true },
    showCounter: { type: Boolean, attribute: "show-counter", reflect: true },
  };

  /** Visual style of the textarea container (`"outlined"` or `"filled"`). */
  declare variant: TextareaVariant;

  /** Size preset controlling padding, radius, and typography scale. */
  declare size: TextareaSize;

  /** Visible label text associated with the internal `<textarea>`. */
  declare label: string;

  /** Visually hides the label while keeping it accessible to screen readers. */
  declare hideLabel: boolean;

  /** Placeholder hint shown inside the `<textarea>` when empty. */
  declare placeholder: string;

  /** Helper text displayed below the control and linked via `aria-describedby`. */
  declare hint: string;

  /** Explicit error message displayed immediately (e.g., from schema or server validation). */
  declare error: string;

  /** Makes the textarea read-only, preserving value submission while barring constraint validation. */
  declare readOnly: boolean;

  /** Visible row count of the native `<textarea>` and minimum height basis for `resize="auto"`. */
  declare rows: number;

  /** Resize behavior (`vertical`, `none`, `both`, or `auto` using `field-sizing: content`). */
  declare resize: TextareaResize;

  /** Line wrapping mode forwarded to the native `<textarea>` (`soft`, `hard`, or `off`). */
  declare wrap: TextareaWrap;

  /** Minimum allowed character count for native constraint validation. */
  declare minLength: number | undefined;

  /** Maximum allowed character count enforced by the native `<textarea>`. */
  declare maxLength: number | undefined;

  /** Browser autofill hint forwarded to the internal `<textarea>`. */
  declare autocomplete: string;

  /** Virtual keyboard hint forwarded to the internal `<textarea>`. */
  declare inputMode: string;

  /** Virtual keyboard action key hint forwarded to the internal `<textarea>`. */
  declare enterKeyHint: string;

  /** Requests focus on the internal `<textarea>` when rendered. */
  declare autofocus: boolean;

  /** Displays a live character counter in the footer (`len` or `len / maxLength`). */
  declare showCounter: boolean;

  #value = "";
  #defaultValue = "";
  #dirtyValue = false;
  #slotPresence: Record<TextareaSlotName, boolean> = {
    label: false,
    hint: false,
    error: false,
  };

  constructor() {
    super();
    this.variant = "outlined";
    this.size = "md";
    this.label = "";
    this.hideLabel = false;
    this.placeholder = "";
    this.hint = "";
    this.error = "";
    this.readOnly = false;
    this.rows = DEFAULT_ROWS;
    this.resize = "vertical";
    this.wrap = "soft";
    this.autocomplete = "";
    this.inputMode = "";
    this.enterKeyHint = "";
    this.autofocus = false;
    this.showCounter = false;
  }

  /** Current text value of the textarea. Does not reflect to the `value` attribute. */
  get value(): string {
    return this.#value;
  }

  set value(next: string) {
    const normalized = next ?? "";
    const oldValue = this.#value;
    this.#dirtyValue = true;
    this.#value = normalized;
    this.requestUpdate("value", oldValue);
  }

  /** Initial value restored when the owning `<form>` resets; updates live `value` while pristine. */
  get defaultValue(): string {
    return this.#defaultValue;
  }

  set defaultValue(value: string) {
    const normalized = value ?? "";
    this.#defaultValue = normalized;
    if (!this.#dirtyValue) {
      this.#setCleanValue(normalized);
    }
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    if (name === "value") {
      this.#defaultValue = newVal ?? "";
      if (!this.#dirtyValue) {
        this.#setCleanValue(this.#defaultValue);
      }
      return;
    }

    super.attributeChangedCallback(name, oldVal, newVal);
    if (name === "aria-label") {
      this.requestUpdate();
    }
  }

  /** Selects all text inside the internal `<textarea>`. */
  select(): void {
    this.#textareaElement?.select();
  }

  /** Sets the text selection range inside the internal `<textarea>`. */
  setSelectionRange(
    start: number | null,
    end: number | null,
    direction?: "forward" | "backward" | "none",
  ): void {
    this.#textareaElement?.setSelectionRange(start, end, direction);
  }

  protected override get isReadOnly(): boolean {
    return this.readOnly;
  }

  protected override getFormValue(): FormValue {
    return this.value ?? "";
  }

  protected override getFormValidity(): FormValidityInput {
    return FormControlController.fromNativeControl(this.#textareaElement);
  }

  protected override getValidationAnchor(): HTMLElement | null {
    return this.#textareaElement;
  }

  protected override resetFormControl(): void {
    this.#dirtyValue = false;
    this.#setCleanValue(this.#defaultValue);
    const textarea = this.#textareaElement;
    if (textarea) {
      textarea.value = this.#defaultValue;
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
      for (const name of Object.keys(this.#slotPresence) as TextareaSlotName[]) {
        this.#slotPresence[name] = children.some((child) => child.getAttribute("slot") === name);
      }
    }

    this.#syncExplicitErrorState();
  }

  #setCleanValue(next: string): void {
    const oldValue = this.#value;
    this.#value = next;
    this.requestUpdate("value", oldValue);
  }

  get #textareaElement(): HTMLTextAreaElement | null {
    return this.shadowRoot?.querySelector<HTMLTextAreaElement>("textarea[part='textarea']") ?? null;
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
    const textarea = event.currentTarget as HTMLTextAreaElement;
    this.#dirtyValue = true;
    this.value = textarea.value;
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

  readonly #handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const name = slot.name as TextareaSlotName;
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
    const effectiveRows = Number.isInteger(this.rows) && this.rows > 0 ? this.rows : DEFAULT_ROWS;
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
          for="textarea"
          ?hidden=${!hasLabel}
        >
          <slot name="label" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.label ? nothing : label}
          ${this.required && hasLabel ? html`<span class="required-indicator" aria-hidden="true">*</span>` : nothing}
        </label>

        <div class="control" part="control">
          <textarea
            id="textarea"
            class="native-control"
            part="textarea"
            name=${this.name || nothing}
            rows=${effectiveRows}
            wrap=${this.wrap}
            style=${this.resize === "auto" ? `--_textarea-rows: ${effectiveRows}` : nothing}
            .value=${live(value)}
            placeholder=${this.placeholder || nothing}
            ?disabled=${this.isDisabled}
            ?readonly=${this.readOnly}
            ?required=${this.required}
            ?autofocus=${this.autofocus}
            minlength=${this.minLength ?? nothing}
            maxlength=${this.maxLength ?? nothing}
            autocomplete=${this.autocomplete || nothing}
            inputmode=${this.inputMode || nothing}
            enterkeyhint=${this.enterKeyHint || nothing}
            aria-label=${fallbackAriaLabel}
            aria-invalid=${hasVisibleError ? "true" : "false"}
            aria-describedby=${describedBy}
            @input=${this.#handleInput}
            @blur=${this.#handleBlur}
            @change=${this.#handleChange}
          ></textarea>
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
