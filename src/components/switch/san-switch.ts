import {
  type CSSResultGroup,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
} from "lit";
import { live } from "lit/directives/live.js";
import { nonNullString, stringOrDefault } from "../../internal/converters.js";
import { fieldShellStyles } from "../../internal/field-shell.styles.js";
import {
  FormControlController,
  type FormValidityInput,
  type FormValue,
} from "../../internal/form-control-controller.js";
import { FormControlElement } from "../../internal/form-control-element.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { switchStyles } from "./san-switch.styles.js";

/** Size scale of `<san-switch>`. */
export type SwitchSize = "sm" | "md" | "lg";

/** Placement of the visible label relative to the switch track. */
export type SwitchLabelPosition = "end" | "start";

type SwitchSlotName = "label" | "hint" | "error";

/** Form state snapshot stored for browser restore. */
type SwitchFormState = "checked" | "unchecked";

const DEFAULT_VALUE = "on";

// Converters skip programmatic `null`; see src/internal/converters.ts for the reader guards.
const valueOrDefault = stringOrDefault(DEFAULT_VALUE);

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
 * Form-associated binary switch with built-in label, helper text,
 * configurable label placement, and interaction-aware constraint validation.
 *
 * @tagname san-switch
 * @summary Self-contained form-associated binary switch with Sanctuary glazing and 3-layer validation.
 *
 * @slot label - Custom label content overriding the `label` attribute text.
 * @slot hint - Custom helper text overriding the `hint` attribute text.
 * @slot error - Custom error content overriding the `error` attribute and native validation message.
 *
 * @csspart field - Outer vertical stack wrapping the switch row and footer.
 * @csspart control - Internal `<label>` row wrapping the switch track and label text.
 * @csspart track - Pill track container sizing the switch control and sliding thumb.
 * @csspart input - Native `<input type="checkbox" role="switch">` drawn as the pill track.
 * @csspart thumb - Sliding circular indicator rendered inside the track.
 * @csspart label - Label text container.
 * @csspart footer - Footer row wrapping error and hint messages.
 * @csspart error - Error message container linked to `aria-describedby` only while visible.
 * @csspart hint - Helper text container linked to `aria-describedby` when present.
 *
 * @fires input - Native composed `Event` dispatched when the user toggles the switch.
 * @fires change - Composed `Event` dispatched when the user toggles the switch.
 *
 * @cssprop [--san-switch-width=var(--san-space-10)] - Track width (`--san-space-8` on `sm`, `--san-space-12` on `lg`).
 * @cssprop [--san-switch-height=var(--san-space-6)] - Track height (`--san-space-5` on `sm`, `calc(var(--san-space-6) + var(--san-space-1))` on `lg`).
 * @cssprop [--san-switch-thumb-size] - Thumb diameter; defaults to filling the inner track height minus inset padding.
 * @cssprop [--san-switch-target-size=var(--san-size-control-xs)] - Minimum in-flow hit target around the track; raise to var(--san-size-target-min) for touch-first layouts.
 * @cssprop [--san-switch-radius=var(--san-radius-full)] - Track corner radius.
 * @cssprop [--san-switch-gap=var(--san-space-2)] - Gap between switch track and label text.
 * @cssprop [--san-switch-bg=var(--san-surface-sunken)] - Unchecked track background.
 * @cssprop [--san-switch-border=var(--san-border-strong)] - Unchecked track border color.
 * @cssprop [--san-switch-border-hover=var(--san-text-muted)] - Unchecked track border color on hover.
 * @cssprop [--san-switch-thumb-bg=var(--san-text-muted)] - Unchecked thumb fill.
 * @cssprop [--san-switch-checked-bg=var(--san-glaze-bg)] - Checked track fill.
 * @cssprop [--san-switch-checked-bg-hover=var(--san-glaze-bg-hover)] - Checked track fill on hover.
 * @cssprop [--san-switch-checked-border=var(--san-glaze-border)] - Checked track border color.
 * @cssprop [--san-switch-checked-thumb-bg=var(--san-glaze-fg)] - Checked thumb fill.
 * @cssprop [--san-switch-label-font=var(--san-type-body-md)] - Typography shorthand for the label text.
 * @cssprop [--san-switch-label-color=var(--san-text)] - Label text color.
 */
export class SanSwitch extends FormControlElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit's observedAttributes getter relies on dynamic `this` via `super` to finalize the subclass.
    return [...super.observedAttributes, "aria-label"];
  }

  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    fieldShellStyles,
    switchStyles,
  ];

  static override properties: PropertyDeclarations = {
    ...FormControlElement.properties,
    // Custom accessor tracks dirty checkedness; the `checked` attribute is handled in
    // attributeChangedCallback as `defaultChecked`.
    checked: { type: Boolean, noAccessor: true },
    value: { type: String, converter: valueOrDefault },
    label: { type: String, converter: nonNullString },
    hint: { type: String, converter: nonNullString },
    error: { type: String, converter: nonNullString },
    size: { type: String, reflect: true },
    labelPosition: { type: String, attribute: "label-position", reflect: true },
  };

  /** Value submitted with the owning `<form>` while checked. Defaults to `"on"`. */
  declare value: string;

  /** Visible label text associated with the internal switch. */
  declare label: string;

  /** Helper text displayed below the switch and linked via `aria-describedby`. */
  declare hint: string;

  /** Explicit error message displayed immediately (e.g., from schema or server validation). */
  declare error: string;

  /** Size preset controlling track dimensions and label typography. */
  declare size: SwitchSize;

  /** Placement of the label relative to the switch track (`"end"` or `"start"`). */
  declare labelPosition: SwitchLabelPosition;

  #checked = false;
  #dirtyChecked = false;
  #slotPresence: Record<SwitchSlotName, boolean> = {
    label: false,
    hint: false,
    error: false,
  };

  constructor() {
    super();
    this.value = DEFAULT_VALUE;
    this.label = "";
    this.hint = "";
    this.error = "";
    this.size = "md";
    this.labelPosition = "end";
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
    const state: SwitchFormState = this.checked ? "checked" : "unchecked";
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
      for (const name of Object.keys(this.#slotPresence) as SwitchSlotName[]) {
        this.#slotPresence[name] = children.some((child) => child.getAttribute("slot") === name);
      }
    }

    this.setCustomState("checked", this.checked);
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
    this.formControl.markCommitted();
    this.formControl.sync();
  };

  readonly #handleChange = (): void => {
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  };

  readonly #handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const name = slot.name as SwitchSlotName;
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
          <span class="hit-target">
            <span class="track" part="track">
              <input
                id="input"
                class="native-control"
                part="input"
                type="checkbox"
                role="switch"
                .checked=${live(this.checked)}
                ?disabled=${this.isDisabled}
                ?required=${this.required}
                aria-label=${fallbackAriaLabel}
                aria-invalid=${hasVisibleError ? "true" : "false"}
                aria-describedby=${describedBy}
                @input=${this.#handleInput}
                @change=${this.#handleChange}
              />
              <span class="thumb" part="thumb" aria-hidden="true"></span>
            </span>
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
