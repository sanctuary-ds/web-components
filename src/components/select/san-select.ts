import {
  type CSSResultGroup,
  html,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
} from "lit";
import { nonNullString } from "../../internal/converters.js";
import { fieldShellStyles } from "../../internal/field-shell.styles.js";
import type { FormValidityInput, FormValue } from "../../internal/form-control-controller.js";
import { FormControlElement } from "../../internal/form-control-element.js";
import { AnchorPositionController } from "../../internal/overlay/anchor-position-controller.js";
import { panelStyles } from "../../internal/panel.styles.js";
import { RovingFocusController } from "../../internal/roving-focus-controller.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { isDefaultSelected, SanOption } from "../option/san-option.js";
import { selectStyles } from "./san-select.styles.js";

/** Visual container style of `<san-select>`. */
export type SelectVariant = "outlined" | "filled";

/** Size scale of `<san-select>`. */
export type SelectSize = "sm" | "md" | "lg";

type SelectSlotName = "label" | "start" | "hint" | "error";

const VALUE_MISSING_MESSAGE = "Please select an item in the list.";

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

function renderChevron() {
  return svg`<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3.5 6L8 10.5L12.5 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
  </svg>`;
}

/**
 * Form-associated single or multiple choice field: a trigger button that opens a listbox of
 * `<san-option>` elements (WAI-ARIA select-only combobox alternative: button with
 * `aria-haspopup="listbox"`, real focus on the options). It shares the field shell of
 * `<san-text-field>`: label, hint, error and the same variants and sizes.
 *
 * Nothing is selected by default and the trigger shows `placeholder`. `value` is the first
 * selected value and `values` all of them; `input` and `change` fire after each user
 * selection (not for programmatic changes). A single select closes after choosing; a
 * `multiple` one stays open, marks options with a check and submits the field `name`
 * once per selected value, like a native `<select multiple>`.
 *
 * Keyboard: Enter, Space, ArrowDown or Alt+ArrowDown on the trigger open the listbox on the
 * selected option (else the first enabled one), ArrowUp on the selected (else the last
 * enabled) and a printable character on the matching option; inside it arrows, Home/End and
 * typeahead move focus, Enter/Space select, and Escape or Tab close it and return focus to
 * the trigger (Escape does not close an enclosing `<san-dialog>`).
 *
 * @tagname san-select
 * @summary Form-associated select with a field shell and a popover listbox of `<san-option>`.
 *
 * @slot - `<san-option>` elements.
 * @slot label - Custom label content overriding the `label` attribute text.
 * @slot start - Leading icon or adornment inside the control.
 * @slot hint - Custom helper text overriding the `hint` attribute text.
 * @slot error - Custom error content overriding the `error` attribute and the validation message.
 *
 * @csspart field - Outer vertical stack wrapping label, control, and footer.
 * @csspart label - Label of the trigger.
 * @csspart control - Visual field container wrapping the start adornment, trigger and chevron.
 * @csspart start - Container wrapping the `start` slot.
 * @csspart trigger - The `<button>` that opens the listbox.
 * @csspart value - Displayed value (labels, count or placeholder) inside the trigger.
 * @csspart chevron - Chevron icon.
 * @csspart listbox - The popover listbox that holds the options.
 * @csspart footer - Footer row wrapping the error and hint.
 * @csspart error - Error message container.
 * @csspart hint - Helper text container.
 *
 * @fires input - Composed `Event` after each user selection change.
 * @fires change - Composed `Event` after each user selection change.
 *
 * @cssprop [--san-select-bg=var(--san-surface)] - Control background color (`--san-surface-sunken` for `filled`).
 * @cssprop [--san-select-border=var(--san-border-strong)] - Resting border color (`--san-border-subtle` for `filled`).
 * @cssprop [--san-select-border-hover=var(--san-text-muted)] - Hover border color.
 * @cssprop [--san-select-border-focus=var(--san-accent)] - Focused (or open) border and cast accent color.
 * @cssprop [--san-select-fg=var(--san-text)] - Value text color.
 * @cssprop [--san-select-placeholder-color=var(--san-text-subtle)] - Placeholder text color.
 * @cssprop [--san-select-radius=var(--san-radius-md)] - Control border radius (`--san-radius-sm` on `sm`).
 * @cssprop [--san-select-height=var(--san-size-control-md)] - Control minimum height (`--san-size-control-sm` on `sm`, `--san-size-control-lg` on `lg`).
 * @cssprop [--san-select-padding-inline=var(--san-space-3)] - Horizontal padding inside the control.
 * @cssprop [--san-select-gap=var(--san-space-2)] - Gap between adornment, value and chevron.
 * @cssprop [--san-select-font=var(--san-type-body-md)] - Typography shorthand for the value.
 * @cssprop [--san-select-label-font=var(--san-type-label-md)] - Typography shorthand for the label.
 * @cssprop [--san-select-label-color=var(--san-text)] - Label text color.
 * @cssprop [--san-select-icon-size=var(--san-size-icon-md)] - Size of the chevron and of `start` icons.
 * @cssprop [--san-select-background=var(--san-surface-raised-2)] - Listbox background.
 * @cssprop [--san-select-border-color=var(--san-border-subtle)] - Listbox border color.
 * @cssprop [--san-select-panel-radius=var(--san-radius-md)] - Listbox corner radius.
 * @cssprop [--san-select-shadow=var(--san-elevation-3)] - Listbox shadow.
 * @cssprop [--san-select-panel-padding=var(--san-space-1)] - Space around the options.
 * @cssprop [--san-select-offset=var(--san-space-1)] - Gap between the control and the listbox.
 * @cssprop [--san-select-max-height=24rem] - Maximum listbox block size before scrolling.
 */
export class SanSelect extends FormControlElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit's observedAttributes getter relies on dynamic `this` via `super` to finalize the subclass.
    return [...super.observedAttributes, "aria-label"];
  }

  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    fieldShellStyles,
    panelStyles,
    selectStyles,
  ];

  static override properties: PropertyDeclarations = {
    ...FormControlElement.properties,
    multiple: { type: Boolean, reflect: true },
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String, converter: nonNullString },
    hideLabel: { type: Boolean, attribute: "hide-label", reflect: true },
    placeholder: { type: String, converter: nonNullString },
    hint: { type: String, converter: nonNullString },
    error: { type: String, converter: nonNullString },
    countLabel: { type: String, attribute: "count-label" },
  };

  /** Allows selecting several options; the listbox then stays open while choosing. */
  declare multiple: boolean;

  /** Visual style of the control (`"outlined"` or `"filled"`). */
  declare variant: SelectVariant;

  /** Size preset controlling height, padding, radius, typography, and icon scale. */
  declare size: SelectSize;

  /** Visible label of the trigger. */
  declare label: string;

  /** Visually hides the label while keeping it accessible to screen readers. */
  declare hideLabel: boolean;

  /** Text shown in the trigger while nothing is selected. */
  declare placeholder: string;

  /** Helper text displayed below the control. */
  declare hint: string;

  /** Explicit error message displayed immediately (e.g., from schema or server validation). */
  declare error: string;

  /** Trigger text when three or more options are selected; `{count}` is replaced by the number. */
  declare countLabel: string;

  readonly #position = new AnchorPositionController(this, {
    prefix: "san-select",
    element: () => this.#panel,
    setState: (name, active) => this.setCustomState(name, active),
  });

  readonly #roving: RovingFocusController<SanOption>;
  readonly #optionObserver: MutationObserver;
  #pendingValues: string[] | null = null;
  #focusedOption: SanOption | null = null;
  #focusedIndex = -1;
  #openAtPointerDown = false;
  #slotPresence: Record<SelectSlotName, boolean> = {
    label: false,
    start: false,
    hint: false,
    error: false,
  };

  constructor() {
    super();
    this.multiple = false;
    this.variant = "outlined";
    this.size = "md";
    this.label = "";
    this.hideLabel = false;
    this.placeholder = "";
    this.hint = "";
    this.error = "";
    this.countLabel = "{count} selected";
    this.#roving = new RovingFocusController<SanOption>(this, {
      getItems: () => this.#enabledOptions(),
      findItem: (event) => {
        const target = event.target;
        return target instanceof SanOption && this.contains(target) ? target : null;
      },
      orientation: () => "vertical",
      homeEnd: true,
      typeahead: (option) => option.label,
    });
    this.#optionObserver = new MutationObserver((records) => this.#handleMutations(records));
  }

  /** Value of the first selected option, or `""` when nothing is selected. Setting it selects only that option. */
  get value(): string {
    return this.selectedOptions[0]?.value ?? "";
  }

  set value(value: string) {
    this.values = [value];
  }

  /** Values of all selected options. Setting it selects exactly those options (the first match when not `multiple`). */
  get values(): string[] {
    return this.selectedOptions.map((option) => option.value);
  }

  set values(values: string[]) {
    this.#applyValues(values);
  }

  /** The selected `<san-option>` elements, in document order. */
  get selectedOptions(): SanOption[] {
    return this.#options().filter((option) => option.selected);
  }

  /** Whether the listbox is currently open. */
  get open(): boolean {
    return this.#panel?.matches(":popover-open") ?? false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("focusin", this.#handleFocusIn);
    this.addEventListener("keydown", this.#handleKeydown);
    this.addEventListener("click", this.#handleClick);
    this.addEventListener("pointermove", this.#handlePointerMove);
    this.#optionObserver.observe(this, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["value", "selected", "disabled"],
    });
  }

  override disconnectedCallback(): void {
    this.removeEventListener("focusin", this.#handleFocusIn);
    this.removeEventListener("keydown", this.#handleKeydown);
    this.removeEventListener("click", this.#handleClick);
    this.removeEventListener("pointermove", this.#handlePointerMove);
    this.#optionObserver.disconnect();
    this.#dismissed();
    super.disconnectedCallback();
  }

  override attributeChangedCallback(
    name: string,
    oldVal: string | null,
    newVal: string | null,
  ): void {
    super.attributeChangedCallback(name, oldVal, newVal);
    if (name === "aria-label") {
      this.requestUpdate();
    }
  }

  /** Opens the listbox and focuses the selected option (else the first enabled one). */
  show(): void {
    this.#open("selected");
  }

  /** Closes the listbox. */
  hide(): void {
    if (this.open) {
      this.#panel?.hidePopover();
      this.#dismissed();
    }
  }

  protected override getFormValue(): FormValue {
    const selected = this.selectedOptions;
    const first = selected[0];
    if (!first) {
      return null;
    }
    if (!this.multiple) {
      return first.value;
    }
    if (!this.name) {
      return null;
    }
    const data = new FormData();
    for (const option of selected) {
      data.append(this.name, option.value);
    }
    return data;
  }

  protected override getFormState(): FormValue {
    const selected = this.selectedOptions;
    if (selected.length === 0) {
      return null;
    }
    if (!this.multiple) {
      return selected[0]?.value ?? null;
    }
    const data = new FormData();
    for (const option of selected) {
      data.append(this.name || "value", option.value);
    }
    return data;
  }

  protected override getFormValidity(): FormValidityInput {
    const missing = this.required && this.selectedOptions.length === 0;
    return {
      flags: missing ? { valueMissing: true } : {},
      message: missing ? VALUE_MISSING_MESSAGE : "",
      anchor: this.#trigger ?? undefined,
    };
  }

  protected override getValidationAnchor(): HTMLElement | null {
    return this.#trigger;
  }

  protected override resetFormControl(): void {
    this.#pendingValues = null;
    const options = this.#options();
    for (const option of options) {
      option.selected = isDefaultSelected(option);
    }
    if (!this.multiple) {
      this.#enforceSingle();
    }
  }

  protected override restoreFormState(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.#applyValues([state]);
    } else if (state instanceof FormData) {
      const values = state
        .getAll(this.name || "value")
        .filter((entry): entry is string => typeof entry === "string");
      this.#applyValues(values);
    }
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (!this.hasUpdated) {
      const children = Array.from(this.children);
      for (const name of Object.keys(this.#slotPresence) as SelectSlotName[]) {
        this.#slotPresence[name] = children.some((child) => child.getAttribute("slot") === name);
      }
      this.#syncOptions();
    } else if (changed.has("multiple") && !this.multiple) {
      this.#enforceSingle(this.selectedOptions[0]);
    }
    this.setCustomState("error", !this.isDisabled && this.#hasExplicitError);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (this.isDisabled && this.open) {
      this.hide();
    }
  }

  get #panel(): HTMLElement {
    return this.renderRoot.querySelector(".panel") as HTMLElement;
  }

  get #control(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".control");
  }

  get #trigger(): HTMLButtonElement | null {
    return this.renderRoot.querySelector<HTMLButtonElement>("button[part='trigger']");
  }

  get #hasExplicitError(): boolean {
    return (this.error ?? "").trim().length > 0 || this.#slotPresence.error;
  }

  #options(): SanOption[] {
    return [...this.querySelectorAll("san-option")].filter(
      (option): option is SanOption => option instanceof SanOption,
    );
  }

  #enabledOptions(): SanOption[] {
    return this.#options().filter((option) => !option.disabled);
  }

  /** Selects exactly `values`; kept pending while the select has no options yet. */
  #applyValues(values: string[]): void {
    const options = this.#options();
    if (options.length === 0) {
      this.#pendingValues = [...values];
      return;
    }
    this.#pendingValues = null;
    const wanted = new Set(values);
    let taken = false;
    for (const option of options) {
      const on: boolean = wanted.has(option.value) && (this.multiple || !taken);
      if (on) {
        taken = true;
      }
      option.selected = on;
    }
    this.#valueChanged();
  }

  /** Keeps one selected option (`keep`, else the last one) when the select is not `multiple`. */
  #enforceSingle(keep?: SanOption): void {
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

  /** Reconciles selection and form state after options appeared, changed or were removed. */
  #syncOptions(preferred?: SanOption): void {
    if (this.#pendingValues && this.#options().length > 0) {
      this.#applyValues(this.#pendingValues);
      return;
    }
    if (!this.multiple) {
      this.#enforceSingle(preferred);
    }
    this.#valueChanged();
  }

  #valueChanged(): void {
    this.formControl.sync();
    this.requestUpdate();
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
    this.#syncOptions(preferred);
    this.#refocusIfLost();
  }

  #triggerText(): { text: string; placeholder: boolean } {
    const labels = this.selectedOptions.map((option) => option.label);
    if (labels.length === 0) {
      return { text: this.placeholder ?? "", placeholder: true };
    }
    if (labels.length <= 2) {
      return { text: labels.join(", "), placeholder: false };
    }
    const template = this.countLabel ?? "{count} selected";
    return { text: template.replaceAll("{count}", String(labels.length)), placeholder: false };
  }

  #open(target: "selected" | "last" | SanOption): void {
    const control = this.#control;
    if (!control || this.isDisabled || !this.isConnected || this.open) {
      return;
    }
    const panel = this.#panel;
    this.#position.attach(control, "bottom", "start");
    panel.style.setProperty("--_panel-min-width", `${control.getBoundingClientRect().width}px`);
    panel.showPopover();
    if (!this.open) {
      return;
    }
    this.#position.update();
    this.#roving.resetTypeahead();
    this.#openAtPointerDown = false;
    this.setCustomState("open", true);
    this.requestUpdate();
    document.addEventListener("keydown", this.#handleDocumentKeydown, { capture: true });

    const enabled = this.#enabledOptions();
    const selected = enabled.find((option) => option.selected);
    const focus =
      target === "selected"
        ? (selected ?? enabled[0])
        : target === "last"
          ? (selected ?? enabled.at(-1))
          : target;
    focus?.focus();
  }

  /** Closes the listbox and returns focus to the trigger. */
  #close(): void {
    this.hide();
    this.#trigger?.focus();
  }

  /** Cleans up after the listbox closed (hide(), light dismiss or removal). */
  #dismissed(): void {
    this.#position.release();
    this.#focusedOption = null;
    this.setCustomState("open", false);
    document.removeEventListener("keydown", this.#handleDocumentKeydown, { capture: true });
    if (this.hasUpdated) {
      this.requestUpdate();
    }
  }

  /**
   * Keeps keyboard navigation alive when the focused option becomes disabled, is removed or
   * is replaced while open: focus moves to the enabled option at the same position (next,
   * else previous), else the listbox closes and focus returns to the trigger.
   */
  #refocusIfLost(): void {
    const current = this.#focusedOption;
    if (!this.open || !current) {
      return;
    }
    const removed = !this.contains(current);
    if (!removed && !current.disabled) {
      return;
    }
    const all = this.#options();
    const index = removed ? this.#focusedIndex : all.indexOf(current);
    const nextStart = removed ? index : index + 1;
    const enabled = (option: SanOption) => !option.disabled;
    const target =
      all.slice(nextStart).find(enabled) ?? all.slice(0, index).reverse().find(enabled);
    this.#focusedOption = null;
    if (!target) {
      this.#close();
    } else if (target.hasUpdated) {
      target.focus();
    } else {
      void target.updateComplete.then(() => (this.open ? target.focus() : undefined));
    }
  }

  #optionFrom(event: Event): SanOption | null {
    for (const target of event.composedPath()) {
      if (target === this) {
        return null;
      }
      if (target instanceof SanOption) {
        return target;
      }
    }
    return null;
  }

  /** Applies a user choice, then reports it like a native `<select>`. */
  #choose(option: SanOption): void {
    if (option.disabled || this.isDisabled) {
      return;
    }
    let changed = false;
    if (this.multiple) {
      option.selected = !option.selected;
      changed = true;
    } else if (!option.selected) {
      for (const candidate of this.#options()) {
        candidate.selected = candidate === option;
      }
      changed = true;
    }
    this.#valueChanged();
    this.formControl.markCommitted();
    if (!this.multiple) {
      this.#close();
    }
    if (changed) {
      this.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
    }
  }

  readonly #handleFocusIn = (event: FocusEvent): void => {
    const target = event.target;
    this.#focusedOption = target instanceof SanOption ? target : null;
    this.#focusedIndex = this.#focusedOption ? this.#options().indexOf(this.#focusedOption) : -1;
  };

  readonly #handleKeydown = (event: KeyboardEvent): void => {
    const option = this.#optionFrom(event);
    if (!option) {
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      this.#close();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.#choose(option);
    }
  };

  readonly #handleClick = (event: MouseEvent): void => {
    const option = this.#optionFrom(event);
    if (option) {
      this.#choose(option);
    }
  };

  readonly #handlePointerMove = (event: PointerEvent): void => {
    const option = this.#optionFrom(event);
    if (this.open && option && !option.disabled && document.activeElement !== option) {
      option.focus();
    }
  };

  readonly #handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.open) {
      // Consumed so an enclosing dialog stays open; only the listbox closes.
      event.preventDefault();
      event.stopPropagation();
      this.#close();
    }
  };

  readonly #handleToggle = (event: Event): void => {
    if ((event as ToggleEvent).newState === "closed") {
      this.#dismissed();
    }
    this.requestUpdate();
  };

  readonly #handlePanelMouseDown = (event: MouseEvent): void => {
    // Keeps focus on the highlighted option instead of moving it to the clicked content.
    event.preventDefault();
  };

  readonly #handleControlPointerDown = (): void => {
    // Light dismiss closes the listbox before the click event, so remember whether it was
    // open when the press began; the click then toggles it closed instead of reopening it.
    this.#openAtPointerDown = this.open;
  };

  readonly #handleControlClick = (event: MouseEvent): void => {
    if (this.isDisabled) {
      return;
    }
    // Only pointer clicks (detail > 0) have a preceding pointerdown.
    const openedBeforePress = event.detail > 0 && this.#openAtPointerDown;
    this.#openAtPointerDown = false;
    if (openedBeforePress || this.open) {
      this.#close();
    } else {
      this.#open("selected");
    }
  };

  readonly #handleTriggerKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled || this.open || event.ctrlKey || event.metaKey) {
      return;
    }
    const { key } = event;
    if (key === "Enter" || key === " " || key === "ArrowDown") {
      event.preventDefault();
      this.#open("selected");
    } else if (key === "ArrowUp") {
      event.preventDefault();
      this.#open("last");
    } else if (key.length === 1 && !event.altKey) {
      const match = this.#enabledOptions().find((option) =>
        option.label.toLowerCase().startsWith(key.toLowerCase()),
      );
      if (match) {
        event.preventDefault();
        this.#open(match);
      }
    }
  };

  readonly #handleTriggerKeyup = (event: KeyboardEvent): void => {
    // Space activates a button on release; opening happened on keydown.
    if (event.key === " ") {
      event.preventDefault();
    }
  };

  readonly #handleLabelClick = (): void => {
    this.#trigger?.focus();
  };

  readonly #handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const name = slot.name as SelectSlotName;
    const next = hasAssignedContent(slot);
    if (next !== this.#slotPresence[name]) {
      this.#slotPresence[name] = next;
      this.requestUpdate();
    }
  };

  readonly #handleOptionsSlotChange = (): void => {
    this.#syncOptions();
  };

  protected override render() {
    const label = this.label ?? "";
    const hint = this.hint ?? "";
    const hasLabel = this.#slotPresence.label || label.trim().length > 0;
    const hasHint = this.#slotPresence.hint || hint.trim().length > 0;
    const hasVisibleError = !this.isDisabled && (this.#hasExplicitError || this.showError);
    const errorMessage =
      (this.error ?? "").trim() || (this.showError ? this.validationMessage : "");
    const describedBy = [hasVisibleError ? "error" : "", hasHint ? "hint" : ""]
      .filter(Boolean)
      .join(" ");
    const ariaLabel = this.getAttribute("aria-label") || "";
    const display = this.#triggerText();
    const open = this.open;

    return html`
      <div class="field" part="field">
        <label
          id="label"
          class=${this.hideLabel ? "label sr-only" : "label"}
          part="label"
          ?hidden=${!hasLabel}
          @click=${this.#handleLabelClick}
        >
          <slot name="label" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.label ? nothing : label}
          ${this.required && hasLabel ? html`<span class="required-indicator" aria-hidden="true">*</span>` : nothing}
        </label>

        <div
          class="control"
          part="control"
          @pointerdown=${this.#handleControlPointerDown}
          @click=${this.#handleControlClick}
        >
          <span class="start" part="start" ?hidden=${!this.#slotPresence.start}>
            <slot name="start" @slotchange=${this.#handleSlotChange}></slot>
          </span>

          <button
            id="trigger"
            type="button"
            class="native-control"
            part="trigger"
            ?disabled=${this.isDisabled}
            aria-haspopup="listbox"
            aria-expanded=${open ? "true" : "false"}
            aria-controls="panel"
            aria-label=${!hasLabel && ariaLabel ? ariaLabel : nothing}
            aria-labelledby=${hasLabel ? "label value" : ariaLabel ? "trigger value" : "value"}
            aria-describedby=${describedBy || nothing}
            @keydown=${this.#handleTriggerKeydown}
            @keyup=${this.#handleTriggerKeyup}
          >
            <span id="value" class=${display.placeholder ? "value placeholder" : "value"} part="value">${display.text}</span>
          </button>

          <span class="chevron" part="chevron" aria-hidden="true">${renderChevron()}</span>
        </div>

        <div class="footer" part="footer" ?hidden=${!(hasVisibleError || hasHint)}>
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

      <div
        id="panel"
        class="panel"
        part="listbox"
        role="listbox"
        popover="auto"
        aria-multiselectable=${this.multiple ? "true" : nothing}
        aria-labelledby=${hasLabel ? "label" : nothing}
        aria-label=${hasLabel ? nothing : ariaLabel || this.placeholder || nothing}
        @toggle=${this.#handleToggle}
        @mousedown=${this.#handlePanelMouseDown}
      >
        <slot @slotchange=${this.#handleOptionsSlotChange}></slot>
      </div>
    `;
  }
}
