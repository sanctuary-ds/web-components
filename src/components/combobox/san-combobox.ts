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
import type { FormValidityInput, FormValue } from "../../internal/form-control-controller.js";
import { FormControlElement } from "../../internal/form-control-element.js";
import { OptionListController, stateName } from "../../internal/option-list-controller.js";
import { AnchorPositionController } from "../../internal/overlay/anchor-position-controller.js";
import { panelStyles } from "../../internal/panel.styles.js";
import { focusStyles } from "../../styles/focus.js";
import { resetStyles } from "../../styles/reset.js";
import { SanOption } from "../option/san-option.js";
import { comboboxStyles } from "./san-combobox.styles.js";

/** Visual container style of `<san-combobox>`. */
export type ComboboxVariant = "outlined" | "filled";

/** Size scale of `<san-combobox>`. */
export type ComboboxSize = "sm" | "md" | "lg";

/** Filtering mode of `<san-combobox>`: built-in `"contains"` or application-driven `"none"`. */
export type ComboboxFilter = "contains" | "none";

type ComboboxSlotName = "label" | "start" | "hint" | "error";

const VALUE_MISSING_MESSAGE = "Please fill out this field.";

function hasAssignedContent(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      return true;
    }
    return node.nodeType === Node.TEXT_NODE && (node.textContent?.trim().length ?? 0) > 0;
  });
}

/** Case- and diacritic-insensitive form of `text` used to match the query. */
function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** `ariaActiveDescendantElement` (element reflection) is not in every `lib.dom`. */
interface ActiveDescendantReflection {
  ariaActiveDescendantElement: Element | null;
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

/** A selected entry shown as a chip: an option, or a custom value typed by the user. */
type ChipEntry = { label: string; option: SanOption } | { label: string; custom: string };

/**
 * Form-associated editable combobox: a native text input that filters a popover listbox of
 * `<san-option>` elements (WAI-ARIA list autocomplete combobox: real focus stays in the
 * input and the active option is exposed through `ariaActiveDescendantElement`, since ID
 * references cannot reach the light-DOM options). It shares the field
 * shell of `<san-text-field>` and `<san-select>`: label, hint, error, variants and sizes.
 *
 * Nothing is selected by default. `value` is the first selected value and `values` all of
 * them; a `multiple` combobox shows the selection as removable `<san-chip>` elements before
 * the input (Backspace in an empty input removes the last one) and submits the field `name`
 * once per value. By default only options can be selected: when the field loses focus the
 * text returns to the selected label (an empty input clears the selection). With
 * `allow-custom`, free text is accepted as a value as well.
 *
 * Options whose label does not contain the typed text (ignoring case and diacritics) are
 * hidden while `filter="contains"`; with `filter="none"` the application filters, for example
 * asynchronously, by listening to the `input` event and reading `inputValue`. Typing never
 * writes into the input and never activates an option (`aria-autocomplete="list"`).
 *
 * Keyboard: typing, ArrowDown, ArrowUp or Alt+ArrowDown open the listbox; ArrowDown and
 * ArrowUp move the active option (wrapping), Enter selects it, Escape or Alt+ArrowUp closes
 * it (Escape does not close an enclosing `<san-dialog>`), Tab and blur close it and commit
 * the text; Left, Right, Home and End edit the text.
 *
 * @tagname san-combobox
 * @summary Form-associated combobox with a text input, filtering, chips and a popover listbox of `<san-option>`.
 *
 * @slot - `<san-option>` elements.
 * @slot label - Custom label content overriding the `label` attribute text.
 * @slot start - Leading icon or adornment inside the control.
 * @slot hint - Custom helper text overriding the `hint` attribute text.
 * @slot error - Custom error content overriding the `error` attribute and the validation message.
 *
 * @csspart field - Outer vertical stack wrapping label, control, and footer.
 * @csspart label - Label of the input.
 * @csspart control - Visual field container wrapping the start adornment, chips, input and chevron.
 * @csspart start - Container wrapping the `start` slot.
 * @csspart entries - Row wrapping the chips and the input.
 * @csspart chip - A removable `<san-chip>` of a selected value (`multiple`).
 * @csspart input - The native `<input>`.
 * @csspart chevron - Chevron button that toggles the listbox with the pointer.
 * @csspart listbox - The popover listbox that holds the options.
 * @csspart empty - Message shown when no option matches.
 * @csspart loading - Message shown in the listbox while `loading` is set.
 * @csspart footer - Footer row wrapping the error and hint.
 * @csspart error - Error message container.
 * @csspart hint - Helper text container.
 *
 * @fires input - Composed `InputEvent` after each user edit of the text; read `inputValue` for the query.
 * @fires change - Composed `Event` after each user change of `value` or `values`.
 *
 * @cssprop [--san-combobox-bg=var(--san-surface)] - Control background color (`--san-surface-sunken` for `filled`).
 * @cssprop [--san-combobox-border=var(--san-border-strong)] - Resting border color (`--san-border-subtle` for `filled`).
 * @cssprop [--san-combobox-border-hover=var(--san-text-muted)] - Hover border color.
 * @cssprop [--san-combobox-border-focus=var(--san-accent)] - Focused border and cast accent color.
 * @cssprop [--san-combobox-fg=var(--san-text)] - Input text color.
 * @cssprop [--san-combobox-placeholder-color=var(--san-text-subtle)] - Placeholder text color.
 * @cssprop [--san-combobox-radius=var(--san-radius-md)] - Control border radius (`--san-radius-sm` on `sm`).
 * @cssprop [--san-combobox-height=var(--san-size-control-md)] - Control minimum height (`--san-size-control-sm` on `sm`, `--san-size-control-lg` on `lg`).
 * @cssprop [--san-combobox-padding-inline=var(--san-space-3)] - Horizontal padding inside the control.
 * @cssprop [--san-combobox-gap=var(--san-space-2)] - Gap between adornment, entries and chevron.
 * @cssprop [--san-combobox-chip-gap=var(--san-space-1)] - Gap between chips and the input.
 * @cssprop [--san-combobox-font=var(--san-type-body-md)] - Typography shorthand for the input.
 * @cssprop [--san-combobox-label-font=var(--san-type-label-md)] - Typography shorthand for the label.
 * @cssprop [--san-combobox-label-color=var(--san-text)] - Label text color.
 * @cssprop [--san-combobox-icon-size=var(--san-size-icon-md)] - Size of the chevron and of `start` icons.
 * @cssprop [--san-combobox-background=var(--san-surface-raised-2)] - Listbox background.
 * @cssprop [--san-combobox-border-color=var(--san-border-subtle)] - Listbox border color.
 * @cssprop [--san-combobox-panel-radius=var(--san-radius-md)] - Listbox corner radius.
 * @cssprop [--san-combobox-shadow=var(--san-elevation-3)] - Listbox shadow.
 * @cssprop [--san-combobox-panel-padding=var(--san-space-1)] - Space around the options.
 * @cssprop [--san-combobox-offset=var(--san-space-1)] - Gap between the control and the listbox.
 * @cssprop [--san-combobox-max-height=24rem] - Maximum listbox block size before scrolling.
 */
export class SanCombobox extends FormControlElement {
  static override get observedAttributes(): string[] {
    // biome-ignore lint/complexity/noThisInStatic: Lit's observedAttributes getter relies on dynamic `this` via `super` to finalize the subclass.
    return [...super.observedAttributes, "aria-label"];
  }

  static override styles: CSSResultGroup = [
    resetStyles,
    focusStyles,
    fieldShellStyles,
    panelStyles,
    comboboxStyles,
  ];

  static override properties: PropertyDeclarations = {
    ...FormControlElement.properties,
    multiple: { type: Boolean, reflect: true },
    allowCustom: { type: Boolean, attribute: "allow-custom", reflect: true },
    filter: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    size: { type: String, reflect: true },
    label: { type: String, converter: nonNullString },
    hideLabel: { type: Boolean, attribute: "hide-label", reflect: true },
    placeholder: { type: String, converter: nonNullString },
    hint: { type: String, converter: nonNullString },
    error: { type: String, converter: nonNullString },
    emptyLabel: { type: String, attribute: "empty-label" },
    loading: { type: Boolean, reflect: true },
    loadingLabel: { type: String, attribute: "loading-label" },
  };

  /** Allows selecting several options, shown as chips; the listbox then stays open while choosing. */
  declare multiple: boolean;

  /** Accepts free text as a value in addition to the options. */
  declare allowCustom: boolean;

  /** `"contains"` hides options not containing the typed text; `"none"` leaves filtering to the application. */
  declare filter: ComboboxFilter;

  /** Visual style of the control (`"outlined"` or `"filled"`). */
  declare variant: ComboboxVariant;

  /** Size preset controlling height, padding, radius, typography, and icon scale. */
  declare size: ComboboxSize;

  /** Visible label of the input. */
  declare label: string;

  /** Visually hides the label while keeping it accessible to screen readers. */
  declare hideLabel: boolean;

  /** Placeholder shown while the input is empty (and, when `multiple`, nothing is selected). */
  declare placeholder: string;

  /** Helper text displayed below the control. */
  declare hint: string;

  /** Explicit error message displayed immediately (e.g., from schema or server validation). */
  declare error: string;

  /** Message shown in the open listbox when no option matches. */
  declare emptyLabel: string;

  /**
   * Marks the options as loading (e.g. an asynchronous search): the listbox shows `loadingLabel`
   * instead of `emptyLabel`, gets `aria-busy="true"` and announces the label. Options already present stay visible.
   */
  declare loading: boolean;

  /** Message shown (and announced) in the open listbox while `loading`. */
  declare loadingLabel: string;

  readonly #position = new AnchorPositionController(this, {
    prefix: "san-combobox",
    element: () => this.#panel,
    setState: (name, active) => this.setCustomState(name, active),
  });

  readonly #list = new OptionListController(this, {
    multiple: () => this.multiple,
    onChange: () => this.#valueChanged(),
    onMutations: () => this.#reconcile(),
  });

  /** Custom values (free text accepted through `allow-custom`), in insertion order. */
  #custom: string[] = [];
  /** Text currently shown in the input. */
  #text = "";
  /** Whether the text was edited by the user since the last commit (and acts as the query). */
  #dirty = false;
  #active: SanOption | null = null;
  /** Options hidden by the filter, so options hidden by the application are left alone. */
  readonly #hiddenByFilter = new Set<SanOption>();
  #slotPresence: Record<ComboboxSlotName, boolean> = {
    label: false,
    start: false,
    hint: false,
    error: false,
  };

  constructor() {
    super();
    this.multiple = false;
    this.allowCustom = false;
    this.filter = "contains";
    this.variant = "outlined";
    this.size = "md";
    this.label = "";
    this.hideLabel = false;
    this.placeholder = "";
    this.hint = "";
    this.error = "";
    this.emptyLabel = "No results";
    this.loading = false;
    this.loadingLabel = "Loading…";
  }

  /** Value of the first selected option or custom value, or `""` when none. Setting it selects only that value. */
  get value(): string {
    return this.values[0] ?? "";
  }

  set value(value: string) {
    this.values = [value];
  }

  /**
   * Values of all selected options (document order) followed by the custom values. Setting
   * it selects exactly those options; values matching no option become custom values only
   * with `allow-custom`, else they are ignored. The first match wins when not `multiple`.
   */
  get values(): string[] {
    return [...this.#list.values, ...this.#custom];
  }

  set values(values: string[]) {
    this.#assign(values);
  }

  /** The selected `<san-option>` elements, in document order (custom values have none). */
  get selectedOptions(): SanOption[] {
    return this.#list.selectedOptions;
  }

  /** Current text of the input: the query while editing, else the selected label. */
  get inputValue(): string {
    return this.#text;
  }

  /** Whether the listbox is currently open. */
  get open(): boolean {
    return this.#panel?.matches(":popover-open") ?? false;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener("click", this.#handleClick);
    this.addEventListener("pointermove", this.#handlePointerMove);
  }

  override disconnectedCallback(): void {
    this.removeEventListener("click", this.#handleClick);
    this.removeEventListener("pointermove", this.#handlePointerMove);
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

  /** Opens the listbox. */
  show(): void {
    this.#open();
  }

  /** Closes the listbox. */
  hide(): void {
    if (this.open) {
      this.#panel?.hidePopover();
      this.#dismissed();
    }
  }

  protected override getFormValue(): FormValue {
    return this.#serialize(this.#list.formValue(this.name), this.name);
  }

  protected override getFormState(): FormValue {
    return this.#serialize(this.#list.formState(this.name), stateName(this.name));
  }

  protected override getFormValidity(): FormValidityInput {
    const missing = this.required && this.values.length === 0;
    return {
      flags: missing ? { valueMissing: true } : {},
      message: missing ? VALUE_MISSING_MESSAGE : "",
      anchor: this.#input ?? undefined,
    };
  }

  protected override getValidationAnchor(): HTMLElement | null {
    return this.#input;
  }

  protected override resetFormControl(): void {
    this.#custom = [];
    this.#dirty = false;
    this.#list.reset();
    this.#applyFilter();
    this.#valueChanged();
  }

  protected override restoreFormState(state: string | File | FormData | null): void {
    if (typeof state === "string") {
      this.#assign([state]);
    } else if (state instanceof FormData) {
      this.#assign(
        state
          .getAll(stateName(this.name))
          .filter((entry): entry is string => typeof entry === "string"),
      );
    }
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    super.willUpdate(changed);
    if (!this.hasUpdated) {
      const children = Array.from(this.children);
      for (const name of Object.keys(this.#slotPresence) as ComboboxSlotName[]) {
        this.#slotPresence[name] = children.some((child) => child.getAttribute("slot") === name);
      }
      this.#list.sync();
    } else if (changed.has("multiple")) {
      if (!this.multiple) {
        this.#list.enforceSingle(this.selectedOptions[0]);
        this.#custom = this.selectedOptions.length > 0 ? [] : this.#custom.slice(0, 1);
      }
      this.#dirty = false;
      this.#valueChanged();
    }
    this.setCustomState("error", !this.isDisabled && this.#hasExplicitError);
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (this.isDisabled && this.open) {
      this.hide();
    }
    if (changed.get("filter") !== undefined) {
      this.#applyFilter();
    }
  }

  get #panel(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>(".panel") ?? null;
  }

  get #control(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>(".control") ?? null;
  }

  get #input(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>("input[part='input']") ?? null;
  }

  get #hasExplicitError(): boolean {
    return (this.error ?? "").trim().length > 0 || this.#slotPresence.error;
  }

  /** Submission value of the options (`base`) extended with the custom values. */
  #serialize(base: FormValue, key: string): FormValue {
    if (this.#custom.length === 0) {
      return base;
    }
    if (!this.multiple) {
      return base ?? this.#custom[0] ?? null;
    }
    if (!key) {
      return null;
    }
    const data = base instanceof FormData ? base : new FormData();
    for (const custom of this.#custom) {
      data.append(key, custom);
    }
    return data;
  }

  /** Selects exactly `values`, splitting them into options and custom values. */
  #assign(values: string[]): void {
    const wanted = values.filter((value) => value !== "");
    const options = this.#list.options();
    if (options.length === 0 && !this.allowCustom) {
      // Held pending by the list until options exist.
      this.#custom = [];
      this.#list.values = wanted;
    } else {
      const known = new Set(options.map((option) => option.value));
      const matched = wanted.filter((value) => known.has(value));
      const unmatched = this.allowCustom
        ? [...new Set(wanted.filter((value) => !known.has(value)))]
        : [];
      this.#custom = this.multiple ? unmatched : matched.length > 0 ? [] : unmatched.slice(0, 1);
      this.#list.values = matched;
    }
    this.#dirty = false;
    this.#applyFilter();
    this.#valueChanged();
  }

  /** Selection model changed: keeps the form, the shown text and the chips in step. */
  #valueChanged(): void {
    if (!this.multiple && this.selectedOptions.length > 0) {
      this.#custom = [];
    }
    if (!this.#dirty) {
      this.#text = this.multiple ? "" : (this.selectedOptions[0]?.label ?? this.#custom[0] ?? "");
    }
    this.formControl.sync();
    this.requestUpdate();
  }

  /** Options were added, removed or changed: keeps the filter and the active option valid. */
  #reconcile(): void {
    this.#promoteCustom();
    this.#applyFilter();
    const active = this.#active;
    if (active && (!this.contains(active) || active.disabled || active.hidden)) {
      this.#setActive(null);
    }
  }

  /**
   * Custom values whose value matches an option that arrived later become selections of that
   * option (values may be assigned before the options render). Programmatic: no events.
   */
  #promoteCustom(): void {
    if (this.#custom.length === 0) {
      return;
    }
    const byValue = new Map(this.#list.options().map((option) => [option.value, option]));
    const matched = this.#custom.filter((value) => byValue.has(value));
    if (matched.length === 0) {
      return;
    }
    this.#custom = this.#custom.filter((value) => !byValue.has(value));
    const targets = this.multiple
      ? matched
      : this.selectedOptions.length > 0
        ? []
        : matched.slice(0, 1);
    for (const value of targets) {
      const option = byValue.get(value);
      if (option) {
        option.selected = true;
      }
    }
    this.#valueChanged();
  }

  #navigable(): SanOption[] {
    return this.#list.enabledOptions().filter((option) => !option.hidden);
  }

  /** Hides the options not containing the query (while the user is editing). */
  #applyFilter(): void {
    const text = this.#dirty && this.filter === "contains" ? this.#text : "";
    const query = text.trim().length > 0 ? normalize(text) : "";
    let changed = false;
    for (const option of this.#hiddenByFilter) {
      if (!this.contains(option)) {
        // Removed while filtered out: hand it back unhidden in case it is re-inserted.
        this.#hiddenByFilter.delete(option);
        option.hidden = false;
      }
    }
    for (const option of this.#list.options()) {
      if (query && !normalize(option.label).includes(query)) {
        if (!option.hidden) {
          option.hidden = true;
          this.#hiddenByFilter.add(option);
          changed = true;
        }
      } else if (this.#hiddenByFilter.delete(option)) {
        option.hidden = false;
        changed = true;
      }
    }
    if (changed) {
      this.requestUpdate();
    }
  }

  #setActive(option: SanOption | null): void {
    if (option === this.#active) {
      return;
    }
    this.#active?.highlight(false);
    this.#active = option;
    option?.highlight(true);
    const input = this.#input as (HTMLInputElement & ActiveDescendantReflection) | null;
    if (input) {
      // Option elements live in the light DOM: ID references cannot cross the shadow boundary.
      input.ariaActiveDescendantElement = option;
    }
    option?.scrollIntoView({ block: "nearest" });
  }

  #move(direction: 1 | -1): void {
    const options = this.#navigable();
    if (options.length === 0) {
      return;
    }
    const index = this.#active ? options.indexOf(this.#active) : -1;
    if (index < 0) {
      const selected = options.find((option) => option.selected);
      this.#setActive(selected ?? (direction > 0 ? options[0] : options.at(-1)) ?? null);
    } else {
      this.#setActive(options[(index + direction + options.length) % options.length] ?? null);
    }
  }

  #open(): void {
    const control = this.#control;
    const panel = this.#panel;
    if (!control || !panel || this.isDisabled || !this.isConnected || this.open) {
      return;
    }
    this.#position.attach(control, "bottom", "start");
    panel.style.setProperty("--_panel-min-width", `${control.getBoundingClientRect().width}px`);
    panel.showPopover();
    if (!this.open) {
      return;
    }
    this.#position.update();
    this.setCustomState("open", true);
    this.requestUpdate();
    document.addEventListener("keydown", this.#handleDocumentKeydown, { capture: true });
    document.addEventListener("pointerdown", this.#handleDocumentPointerDown, { capture: true });
  }

  /** Cleans up after the listbox closed (hide(), toggle or removal). */
  #dismissed(): void {
    this.#position.release();
    this.#setActive(null);
    this.setCustomState("open", false);
    document.removeEventListener("keydown", this.#handleDocumentKeydown, { capture: true });
    document.removeEventListener("pointerdown", this.#handleDocumentPointerDown, {
      capture: true,
    });
    if (this.hasUpdated) {
      this.requestUpdate();
    }
  }

  #emitChange(): void {
    this.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  }

  /** Drops the query: shows the committed text (selected label, else nothing) and all options. */
  #discardQuery(): void {
    this.#dirty = false;
    this.#applyFilter();
    this.#valueChanged();
  }

  /** Applies a user choice of `values`, then reports it when it changed the selection. */
  #commitValues(values: string[]): void {
    const before = this.values;
    this.#assign(values);
    this.formControl.markCommitted();
    const after = this.values;
    if (before.length !== after.length || before.some((value, index) => value !== after[index])) {
      this.#emitChange();
    }
  }

  #choose(option: SanOption): void {
    if (option.disabled || this.isDisabled) {
      return;
    }
    if (this.multiple) {
      const values = this.values;
      this.#commitValues(
        option.selected
          ? values.filter((value) => value !== option.value)
          : [...values, option.value],
      );
      return;
    }
    this.#commitValues([option.value]);
    this.hide();
  }

  /** Commits the typed text when the field is left (blur or Tab). */
  #commit(): void {
    if (!this.#dirty) {
      return;
    }
    if (this.multiple) {
      this.#discardQuery();
      return;
    }
    const text = this.#text.trim();
    if (text === "") {
      this.#commitValues([]);
    } else if (this.allowCustom) {
      this.#commitValues([this.#matchLabel(text)?.value ?? text]);
    } else {
      this.#discardQuery();
    }
  }

  #matchLabel(text: string): SanOption | undefined {
    const wanted = text.toLowerCase();
    return this.#list.enabledOptions().find((option) => option.label.toLowerCase() === wanted);
  }

  /** Enter without an active option: commits custom text when `allow-custom`. */
  #enterCustom(): void {
    if (!this.allowCustom) {
      return;
    }
    if (!this.multiple) {
      this.#commit();
      this.hide();
      return;
    }
    const text = this.#text.trim();
    if (text === "") {
      return;
    }
    const match = this.#matchLabel(text);
    const value = match?.value ?? text;
    // Both paths clear the query: the multiple input always shows "" once not dirty.
    if (this.values.includes(value)) {
      this.#discardQuery();
    } else {
      this.#commitValues([...this.values, value]);
    }
  }

  #removeLast(): void {
    const values = this.values;
    if (values.length > 0) {
      this.#commitValues(values.slice(0, -1));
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

  readonly #handleClick = (event: MouseEvent): void => {
    const option = this.#optionFrom(event);
    if (option) {
      this.#input?.focus();
      this.#choose(option);
    }
  };

  readonly #handlePointerMove = (event: PointerEvent): void => {
    const option = this.#optionFrom(event);
    if (this.open && option && !option.disabled && !option.hidden) {
      this.#setActive(option);
    }
  };

  readonly #handleDocumentKeydown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && this.open) {
      // Consumed so an enclosing dialog stays open; only the listbox closes.
      event.preventDefault();
      event.stopPropagation();
      this.hide();
    }
  };

  readonly #handleDocumentPointerDown = (event: PointerEvent): void => {
    if (!event.composedPath().includes(this)) {
      this.hide();
    }
  };

  readonly #handleToggle = (event: Event): void => {
    if ((event as ToggleEvent).newState === "closed") {
      this.#dismissed();
    }
    this.requestUpdate();
  };

  readonly #handlePanelMouseDown = (event: MouseEvent): void => {
    // Keeps focus in the input instead of moving it to the clicked content.
    event.preventDefault();
  };

  readonly #handleControlMouseDown = (event: MouseEvent): void => {
    if (event.target !== this.#input) {
      event.preventDefault();
    }
  };

  readonly #handleControlClick = (event: MouseEvent): void => {
    if (
      this.isDisabled ||
      event
        .composedPath()
        .some((node) => node instanceof HTMLElement && node.localName === "san-chip")
    ) {
      return;
    }
    this.#input?.focus();
    this.#open();
  };

  readonly #handleChevronClick = (event: MouseEvent): void => {
    event.stopPropagation();
    if (this.isDisabled) {
      return;
    }
    this.#input?.focus();
    if (this.open) {
      this.hide();
    } else {
      this.#open();
    }
  };

  readonly #handleInput = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    this.#text = input.value;
    this.#dirty = true;
    this.formControl.markDirty();
    this.#setActive(null);
    this.#applyFilter();
    this.#open();
  };

  readonly #handleBlur = (): void => {
    this.#commit();
    this.hide();
    this.formControl.markTouched();
  };

  readonly #handleKeydown = (event: KeyboardEvent): void => {
    if (this.isDisabled || event.isComposing || event.ctrlKey || event.metaKey) {
      return;
    }
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();
        const down = event.key === "ArrowDown";
        if (event.altKey) {
          if (down) {
            this.#open();
          } else {
            this.hide();
          }
          return;
        }
        this.#open();
        this.#move(down ? 1 : -1);
        return;
      }
      case "Enter":
        if (this.open && this.#active) {
          event.preventDefault();
          this.#choose(this.#active);
        } else if (this.allowCustom) {
          event.preventDefault();
          this.#enterCustom();
        } else if (this.open) {
          event.preventDefault();
        }
        return;
      case "Backspace":
        if (this.multiple && this.#text === "") {
          event.preventDefault();
          this.#removeLast();
        }
        return;
      default:
    }
  };

  readonly #handleChipMouseDown = (event: MouseEvent): void => {
    event.preventDefault();
  };

  readonly #handleChipRemove = (event: Event, entry: ChipEntry): void => {
    event.stopPropagation();
    if (this.isDisabled) {
      return;
    }
    const removed = "option" in entry ? entry.option.value : entry.custom;
    this.#commitValues(this.values.filter((value) => value !== removed));
    this.#input?.focus();
  };

  readonly #handleLabelClick = (): void => {
    this.#input?.focus();
  };

  readonly #handleSlotChange = (event: Event): void => {
    const slot = event.currentTarget as HTMLSlotElement;
    const name = slot.name as ComboboxSlotName;
    const next = hasAssignedContent(slot);
    if (next !== this.#slotPresence[name]) {
      this.#slotPresence[name] = next;
      this.requestUpdate();
    }
  };

  readonly #handleOptionsSlotChange = (): void => {
    this.#list.sync();
    this.#reconcile();
  };

  #chipEntries(): ChipEntry[] {
    return [
      ...this.selectedOptions.map((option) => ({ label: option.label, option })),
      ...this.#custom.map((custom) => ({ label: custom, custom })),
    ];
  }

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
    const open = this.open;
    const entries = this.multiple ? this.#chipEntries() : [];
    const empty = open && this.#list.options().every((option) => option.hidden);
    const emptyLabel = this.emptyLabel ?? "No results";
    const loading = this.loading;
    const loadingLabel = this.loadingLabel ?? "Loading…";
    const message = loading ? loadingLabel : empty ? emptyLabel : "";
    const chipSize = this.size === "lg" ? "md" : "sm";

    return html`
      <div class="field" part="field">
        <label
          id="label"
          class=${this.hideLabel ? "label sr-only" : "label"}
          part="label"
          for="input"
          ?hidden=${!hasLabel}
          @click=${this.#handleLabelClick}
        >
          <slot name="label" @slotchange=${this.#handleSlotChange}></slot>${this.#slotPresence.label ? nothing : label}
          ${this.required && hasLabel ? html`<span class="required-indicator" aria-hidden="true">*</span>` : nothing}
        </label>

        <div
          class="control"
          part="control"
          @mousedown=${this.#handleControlMouseDown}
          @click=${this.#handleControlClick}
        >
          <span class="start" part="start" ?hidden=${!this.#slotPresence.start}>
            <slot name="start" @slotchange=${this.#handleSlotChange}></slot>
          </span>

          <div class="entries" part="entries">
            ${entries.map(
              (entry) => html`
                <san-chip
                  part="chip"
                  variant="soft"
                  size=${chipSize}
                  tabindex="-1"
                  removable
                  ?disabled=${this.isDisabled}
                  remove-label=${`Remove ${entry.label}`}
                  @mousedown=${this.#handleChipMouseDown}
                  @remove=${(event: Event) => this.#handleChipRemove(event, entry)}
                >${entry.label}</san-chip>
              `,
            )}
            <input
              id="input"
              class="native-control"
              part="input"
              type="text"
              role="combobox"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              .value=${live(this.#text)}
              placeholder=${(entries.length === 0 && this.placeholder) || nothing}
              ?disabled=${this.isDisabled}
              aria-autocomplete="list"
              aria-expanded=${open ? "true" : "false"}
              aria-controls="panel"
              aria-required=${this.required ? "true" : nothing}
              aria-label=${!hasLabel && ariaLabel ? ariaLabel : nothing}
              aria-invalid=${hasVisibleError ? "true" : "false"}
              aria-describedby=${describedBy || nothing}
              @input=${this.#handleInput}
              @keydown=${this.#handleKeydown}
              @blur=${this.#handleBlur}
            />
          </div>

          <button
            type="button"
            class="chevron"
            part="chevron"
            tabindex="-1"
            aria-hidden="true"
            ?disabled=${this.isDisabled}
            @click=${this.#handleChevronClick}
          >${renderChevron()}</button>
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

        <div class="sr-only" role="status">${open ? message : ""}</div>
      </div>

      <div
        id="panel"
        class="panel"
        part="listbox"
        role="listbox"
        popover="manual"
        aria-multiselectable=${this.multiple ? "true" : nothing}
        aria-busy=${loading ? "true" : nothing}
        aria-labelledby=${hasLabel ? "label" : nothing}
        aria-label=${hasLabel ? nothing : ariaLabel || this.placeholder || nothing}
        @toggle=${this.#handleToggle}
        @mousedown=${this.#handlePanelMouseDown}
      >
        <div class="empty" part="empty" aria-hidden="true" ?hidden=${!empty || loading}>${emptyLabel}</div>
        <div class="empty" part="loading" aria-hidden="true" ?hidden=${!loading}>${loadingLabel}</div>
        <slot @slotchange=${this.#handleOptionsSlotChange}></slot>
      </div>
    `;
  }
}
